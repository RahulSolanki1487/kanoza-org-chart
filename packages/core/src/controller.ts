import { treeKey } from './a11y';
import type { KeyPress, NodeFocus } from './a11y';
import type { DetailBodyOptions } from './details';
import { EXPORT_FORMATS } from './export/formats';
import type { LayoutEngine } from './layout';
import { SearchSession, mergePath } from './search';
import {
  EventHub,
  SizeBatch,
  Store,
  ViewportSession,
  ancestorsOf,
  carryExpansion,
  createInitialState,
  createSnapshotSelector,
  hasUnloadedChildren,
  isShallowEqual,
  mergeSizes,
} from './store';
import type {
  BindingFactory,
  ChartEvents,
  ChartExporter,
  ChartSnapshot,
  ChartState,
  DataSource,
  DataSourceFactory,
  ExportFormat,
  LoadStatus,
  Scheduler,
  Sizes,
} from './store';
import { buildTree, insertRows } from './tree';
import type { DataError, OrgChartOptions, OrgRow, Orientation, SearchPath } from './types';
import type { Size, ViewportOptions } from './viewport';

export interface ControllerDependencies {
  readonly layoutEngine: LayoutEngine;
  /** Decides when a batch of size reports is applied. */
  readonly scheduler: Scheduler;
  /** Waits for a pause in typing before a search. */
  readonly searchDebounce: Scheduler;
  /** Called on `attach` only, so never on a server. */
  readonly createBinding: BindingFactory;
  readonly viewport?: ViewportOptions;
  /** Without one, only the rows in `data` are shown. */
  readonly createDataSource?: DataSourceFactory;
  /** Without one, `exportAs` rejects. */
  readonly exporter?: ChartExporter;
  /** Without one, the controller never moves the keyboard focus. */
  readonly nodeFocus?: NodeFocus;
}

/** `current` while the options that shape the details are the same, also in a new array. */
function keptDetailOptions(current: DetailBodyOptions, options: OrgChartOptions): DetailBodyOptions {
  const { detailFields, enableCustomDetails, detailTemplate } = options;
  const isSame =
    current.enableCustomDetails === enableCustomDetails &&
    current.detailTemplate === detailTemplate &&
    (current.detailFields === detailFields ||
      (current.detailFields?.length === detailFields?.length &&
        !!detailFields?.every((field, index) => isShallowEqual(field, current.detailFields![index]!))));
  return isSame ? current : { detailFields, enableCustomDetails, detailTemplate };
}

/**
 * The chart without its drawing. A wrapper renders `getSnapshot()` after each `subscribe` call,
 * attaches the viewport element, reports card sizes and forwards user input to the actions.
 * Actions ignore ids that are not in the chart.
 */
export class OrgChartController {
  private options: OrgChartOptions = { data: [] };
  /** Size of the panel, sheet or popover on screen; `null` without one. */
  private detailsSize: Size | null = null;
  private readonly store = new Store<ChartState>(createInitialState());
  private readonly events = new EventHub<ChartEvents>(['dataError']);
  private readonly toSnapshot: (state: ChartState) => ChartSnapshot;
  private readonly view: ViewportSession;
  private readonly sizeBatch: SizeBatch;
  private readonly dataSource: DataSource | undefined;
  private readonly search: SearchSession;
  private readonly exporter: ChartExporter | undefined;
  private readonly nodeFocusPort: NodeFocus | undefined;

  private readonly searchKeys: ReadonlyMap<string, () => boolean> = new Map([
    ['ArrowDown', () => (this.moveActive(1), true)],
    ['ArrowUp', () => (this.moveActive(-1), true)],
    [
      'Enter',
      () => {
        const { open } = this.store.getState().search;
        this.chooseResult();
        return open;
      },
    ],
    [
      'Escape',
      () => {
        const { open, query } = this.store.getState().search;
        if (open) this.closeSearch();
        else if (query !== '') this.setQuery('');
        else return false;
        return true;
      },
    ],
  ]);

  constructor(options: OrgChartOptions, dependencies: ControllerDependencies) {
    this.toSnapshot = createSnapshotSelector(dependencies.layoutEngine);
    this.exporter = dependencies.exporter;
    this.nodeFocusPort = dependencies.nodeFocus;
    this.sizeBatch = new SizeBatch(dependencies.scheduler, (reports) => this.applySizes(reports));
    this.view = new ViewportSession(dependencies.createBinding, dependencies.viewport ?? {}, (transform) => {
      if (!isShallowEqual(transform, this.store.getState().transform)) this.store.update({ transform });
    }, (viewportSize) => {
      if (!isShallowEqual(viewportSize, this.store.getState().viewportSize)) this.store.update({ viewportSize });
      this.revealSelected();
    });
    this.dataSource = dependencies.createDataSource?.({
      getOptions: () => this.options,
      getUnloadedIds: () => this.unloadedIds(),
      setLoadStatus: (id, status) => this.setLoadStatus(id, status),
      addChildren: (parentId, rows, expand) => this.addChildren(parentId, rows, expand),
    });
    this.search = new SearchSession(
      {
        getOptions: () => this.options,
        getTree: () => this.store.getState().tree,
        getSearch: () => this.store.getState().search,
        setSearch: (changes) => this.store.update({ search: { ...this.store.getState().search, ...changes } }),
        setMatches: (ids) => this.setMatches(ids),
        addPath: (path) => this.addPath(path),
        reveal: (id) => this.reveal(id),
      },
      dependencies.searchDebounce,
    );
    this.setOptions(options);
    this.fit();
  }

  /** The current view. The same object is returned until something visible changes. */
  readonly getSnapshot = (): ChartSnapshot => this.toSnapshot(this.store.getState());

  /** Calls `listener` after a change. Returns an unsubscribe function. */
  readonly subscribe = (listener: () => void): (() => void) => this.store.subscribe(listener);

  /**
   * Listens to an event. Returns an unsubscribe function. A `dataError` found while nobody was
   * listening, such as in the initial data, is passed to the first listener during this call.
   */
  on<K extends keyof ChartEvents>(name: K, listener: (payload: ChartEvents[K]) => void): () => void {
    return this.events.on(name, listener);
  }

  /** Binds pan and zoom to the element around the stage. Browser only. */
  attach(element: HTMLElement): void {
    this.view.attach(element, this.store.getState().transform);
  }

  detach(): void {
    this.view.detach();
  }

  /**
   * Reports a card's layout size, such as from a `ResizeObserver` border box or `offsetWidth`.
   * `getBoundingClientRect` is wrong here, because it includes the zoom.
   */
  reportSize(id: string, width: number, height: number): void {
    this.sizeBatch.report(id, { width, height });
  }

  /** A photo could not be loaded: its initials are shown until new data is given. */
  reportPhotoError(url: string): void {
    const { failedPhotos } = this.store.getState();
    if (url === '' || failedPhotos.has(url)) return;
    this.store.update({ failedPhotos: new Set(failedPhotos).add(url) });
  }

  /**
   * Changes the given options; `undefined` restores a default. Safe to call on every render: `data`
   * is compared by reference and `fields` by value. Known nodes stay expanded and selected.
   */
  setOptions(changes: Partial<OrgChartOptions>): void {
    const previous = this.options;
    const options = { ...previous, ...changes };
    this.options = options;

    const isNewData =
      options.data !== previous.data || !isShallowEqual(options.fields ?? {}, previous.fields ?? {});
    const data = isNewData ? this.replaceData(options) : { state: {}, errors: [] };
    // An unchanged option must not undo what the user chose with `setOrientation`.
    const isTurned = options.orientation !== previous.orientation;
    this.store.update({
      ...data.state,
      ...(isTurned && { orientation: options.orientation ?? 'vertical' }),
      compact: options.compact ?? false,
      lazy: this.dataSource !== undefined && options.loadChildren !== undefined,
      detailMode: options.detailMode ?? 'panel',
      detailOptions: keptDetailOptions(this.store.getState().detailOptions, options),
      toolbar: options.toolbar ?? true,
    });

    if (isTurned) this.fit();
    else this.view.refresh();
    if (isNewData) this.search.refresh();
    this.emitErrors(data.errors);
  }

  /** Replaces the rows. Pass a new array; a changed one is not noticed. */
  setData(data: readonly OrgRow[]): void {
    this.setOptions({ data });
  }

  /** Expands or collapses a node, and asks the data source for children that are not loaded. */
  toggle(id: string): void {
    const state = this.store.getState();
    const node = state.tree.nodes.get(id);
    if (!node) return;
    this.view.release();
    const expanded = !state.expandedIds.has(id);
    this.setExpanded([id], expanded);
    if (expanded && hasUnloadedChildren(state, node)) this.dataSource?.loadChildren(id);
  }

  /**
   * Expands every node and fits the chart. Children that are not loaded are requested level by level,
   * up to the data source's limit; calling this again goes on from there.
   */
  expandAll(): void {
    this.setExpanded([...this.store.getState().tree.childrenOf.keys()], true);
    this.fit();
    this.dataSource?.loadAll();
  }

  /** Shows the roots only, and fits the chart. */
  collapseAll(): void {
    this.dataSource?.stopLoadAll();
    this.setExpanded([...this.store.getState().expandedIds], false);
    this.fit();
  }

  /**
   * The text in the search box changed. Searches after a pause: with `searchNodes` when given, else in
   * the name, title and department of the loaded nodes. The same text again retries a failed search.
   */
  setQuery(query: string): void {
    this.search.setQuery(query);
  }

  /** Moves the active result, such as by 1 or -1 for the arrow keys. Opens the list when it is closed. */
  moveActive(step: number): void {
    this.search.moveActive(step);
  }

  /** Expands the managers above a result, centres and highlights it, and closes the list. Default: the active result. */
  chooseResult(id?: string): void {
    this.search.choose(id);
  }

  /** Closes the result list, such as on Escape or blur. The query stays, and so does the highlight of a chosen result. */
  closeSearch(): void {
    this.search.close();
  }

  /** Selects a node without an event; `null` clears the selection. */
  select(id: string | null): void {
    if (id !== null && !this.store.getState().tree.nodes.has(id)) return;
    if (id === null) this.detailsSize = null;
    this.store.update({ selectedId: id });
    this.revealSelected();
  }

  /**
   * Reports the layout size of the details panel, sheet or popover when it appears or changes. The
   * chart then pans, if needed, so that the selected card stays in sight. Not for inline details.
   */
  reportDetailsSize(width: number, height: number): void {
    this.detailsSize = { width, height };
    this.revealSelected();
  }

  /** Closes the details view and clears the selection. The focus goes back to the card. */
  closeDetails(): void {
    const { selectedId } = this.store.getState();
    this.select(null);
    if (selectedId === null) return;
    // The card can be hidden in a collapsed branch; its nearest visible manager is next best.
    const ids = [selectedId, ...ancestorsOf(this.store.getState().tree, selectedId)];
    const visible = new Set(this.getSnapshot().nodes.map(({ id }) => id));
    const id = ids.find((candidate) => visible.has(candidate));
    if (id !== undefined) this.focusCard(id);
  }

  /** Says whether the wrapper has a native detail template, which `enableCustomDetails` lets win. */
  setNativeTemplate(nativeTemplate: boolean): void {
    this.store.update({ nativeTemplate });
  }

  /** A key pressed in the chart. Escape closes the result list, else the details. Returns whether it was used. */
  keyDown(key: string): boolean {
    if (key !== 'Escape') return false;
    const { search, selectedId } = this.store.getState();
    if (search.open) this.closeSearch();
    else if (selectedId !== null) this.closeDetails();
    else return false;
    return true;
  }

  /**
   * A key pressed on a card: the arrows, Home and End move the focus, expand and collapse. When it
   * returns `true`, stop the key's default action.
   */
  nodeKeyDown(id: string, press: KeyPress): boolean {
    const { nodes, orientation } = this.getSnapshot();
    const { used, action } = treeKey(press, nodes, id, orientation);
    if (action?.type === 'toggle') {
      this.toggle(action.id);
      this.showNode(action.id);
    } else if (action) {
      this.focusCard(action.id);
      this.showNode(action.id);
    }
    return used;
  }

  /** A card got the focus. It becomes the tab stop, and is panned into view if the keyboard brought it. */
  nodeFocus(id: string): void {
    if (!this.store.getState().tree.nodes.has(id)) return;
    this.store.update({ focusedId: id });
    const { element } = this.view;
    // A click must not move the chart under the pointer.
    if (element && this.nodeFocusPort?.isFromKeyboard(element, id)) this.showNode(id);
  }

  /** A key pressed in the search box. When it returns `true`, stop the key's default action and propagation. */
  searchKeyDown(key: string): boolean {
    return this.searchKeys.get(key)?.() ?? false;
  }

  /** The user activated a card: selects it and emits `nodeClick`. */
  nodeClick(id: string): void {
    const person = this.store.getState().tree.nodes.get(id);
    if (!person) return;
    // Inline details may resize the card now, and the chart should not move under the pointer.
    this.view.release();
    this.select(id);
    // Not every browser focuses a clicked button, and Escape has to reach the chart.
    this.focusCard(id);
    this.events.emit('nodeClick', { id, person });
  }

  /** Expands the managers above a node and centres it. */
  focusNode(id: string): void {
    const { tree } = this.store.getState();
    if (!tree.nodes.has(id)) return;
    this.setExpanded(ancestorsOf(tree, id), true);
    this.store.update({ focusedId: id });
    this.view.hold((viewport) => {
      const node = this.getSnapshot().nodes.find((candidate) => candidate.id === id);
      if (node) viewport.focus(node);
    });
  }

  /** Shows the whole chart, and keeps it in view while cards are measured, until the user does something else. */
  fit(): void {
    this.view.hold((viewport) => viewport.fit(this.getSnapshot().bounds));
  }

  zoomIn(): void {
    this.view.zoomIn();
  }

  zoomOut(): void {
    this.view.zoomOut();
  }

  setOrientation(orientation: Orientation): void {
    if (orientation === this.store.getState().orientation) return;
    this.store.update({ orientation });
    this.fit();
  }

  toggleOrientation(): void {
    this.setOrientation(this.store.getState().orientation === 'vertical' ? 'horizontal' : 'vertical');
  }

  /** The format that `requestExport` saves, from the value of the export control. Others are ignored. */
  setExportFormat(value: string): void {
    const format = EXPORT_FORMATS.find((candidate) => candidate.value === value);
    if (format) this.store.update({ exportFormat: format.value, exportStatus: this.keptExportStatus() });
  }

  /** `exportAs` for a button: a failure shows as `ChartSnapshot.exportStatus` and is not thrown. */
  requestExport(format: ExportFormat = this.store.getState().exportFormat): void {
    if (this.store.getState().exportStatus === 'busy') return;
    this.store.update({ exportStatus: 'busy' });
    void this.exportAs(format).then(
      () => this.store.update({ exportStatus: 'idle' }),
      () => this.store.update({ exportStatus: 'failed' }),
    );
  }

  async exportAs(format: ExportFormat): Promise<void> {
    if (!this.exporter) throw new Error('This chart was created without an exporter.');
    await this.exporter({ format, getSnapshot: this.getSnapshot, element: this.view.element });
  }

  /**
   * Releases the element, listeners and pending work. The state stays, so the chart can be attached
   * and subscribed to again, as React's StrictMode does.
   */
  destroy(): void {
    this.store.clearListeners();
    this.events.clearListeners();
    this.sizeBatch.cancel();
    this.view.detach();
    this.dataSource?.cancel();
    this.search.reset();
    // Requests that were dropped can be made again; finished ones need not be.
    const loads = [...this.store.getState().loads].filter(([, status]) => status !== 'loading');
    this.store.update({ loads: new Map(loads) });
  }

  /** A new choice clears the message of a failed export. */
  private keptExportStatus(): ChartState['exportStatus'] {
    return this.store.getState().exportStatus === 'busy' ? 'busy' : 'idle';
  }

  private revealSelected(): void {
    const { selectedId, detailMode } = this.store.getState();
    if (selectedId === null || !this.detailsSize || detailMode === 'inline') return;
    const card = this.getSnapshot().nodes.find(({ id }) => id === selectedId);
    if (card) this.view.reveal(card, this.coveredHeight());
  }

  /** How much of the bottom of the chart the details hide. */
  private coveredHeight(): number {
    const { viewportSize } = this.store.getState();
    const details = this.detailsSize;
    if (!details) return 0;
    // A bottom sheet lies over the chart: as wide as it and lower. A side panel takes its own space.
    const isSheet = details.width >= viewportSize.width - 1 && details.height < viewportSize.height - 1;
    return isSheet ? details.height : 0;
  }

  /** Pans to a card, and keeps it in view while cards are measured, until the user does something else. */
  private showNode(id: string): void {
    this.view.hold((viewport) => {
      const card = this.getSnapshot().nodes.find((node) => node.id === id);
      if (card) viewport.reveal(card, this.coveredHeight());
    });
  }

  private focusCard(id: string): void {
    this.store.update({ focusedId: id });
    const { element } = this.view;
    if (element) this.nodeFocusPort?.focus(element, id);
  }

  private replaceData({ data, fields, initialDepth }: OrgChartOptions): {
    state: Partial<ChartState>;
    errors: readonly DataError[];
  } {
    this.dataSource?.cancel();
    this.events.discardWaiting('dataError');
    const { tree, errors } = buildTree(data ?? [], fields);
    const { tree: previous, expandedIds, selectedId, sizes } = this.store.getState();
    const state: Partial<ChartState> = {
      tree,
      expandedIds: carryExpansion(previous, expandedIds, tree, initialDepth),
      selectedId: selectedId !== null && tree.nodes.has(selectedId) ? selectedId : null,
      sizes: new Map([...sizes].filter(([id]) => tree.nodes.has(id))),
      loads: new Map(),
      matchIds: new Set(),
      failedPhotos: new Set(),
    };
    return { state, errors };
  }

  private addChildren(parentId: string, rows: readonly OrgRow[], expand: boolean): void {
    const { tree: previous } = this.store.getState();
    const { tree, errors } = insertRows(previous, rows, { fields: this.options.fields, defaultParentId: parentId });
    this.store.update({ tree, loads: this.withLoadStatus(parentId, 'loaded') });
    if (expand && !previous.childrenOf.has(parentId)) this.setExpanded([parentId], true);
    this.view.refresh();
    this.emitErrors(errors);
  }

  private addPath(path: SearchPath): void {
    const { tree, errors } = mergePath(this.store.getState().tree, path, this.options.fields);
    this.store.update({ tree });
    this.emitErrors(errors);
  }

  private reveal(id: string): void {
    this.focusNode(id);
    // A path brings one report per manager; without the others the team would look complete.
    const unloaded = new Set(this.unloadedIds());
    for (const managerId of ancestorsOf(this.store.getState().tree, id)) {
      if (unloaded.has(managerId)) this.dataSource?.loadChildren(managerId);
    }
  }

  private unloadedIds(): string[] {
    const state = this.store.getState();
    return [...state.tree.nodes.values()].filter((node) => hasUnloadedChildren(state, node)).map(({ id }) => id);
  }

  private setLoadStatus(id: string, status: LoadStatus): void {
    this.store.update({ loads: this.withLoadStatus(id, status) });
  }

  private withLoadStatus(id: string, status: LoadStatus): ReadonlyMap<string, LoadStatus> {
    return new Map(this.store.getState().loads).set(id, status);
  }

  private setMatches(ids: readonly string[]): void {
    if (ids.length > 0 || this.store.getState().matchIds.size > 0) this.store.update({ matchIds: new Set(ids) });
  }

  private setExpanded(ids: readonly string[], expanded: boolean): void {
    const { tree, expandedIds } = this.store.getState();
    const changed = ids.filter((id) => tree.childrenOf.has(id) && expandedIds.has(id) !== expanded);
    if (changed.length === 0) return;
    const next = new Set(expandedIds);
    for (const id of changed) {
      if (expanded) next.add(id);
      else next.delete(id);
    }
    this.store.update({ expandedIds: next });
    this.events.emit('expandChange', { ids: changed, expanded });
  }

  private applySizes(reports: Sizes): void {
    const { sizes, tree } = this.store.getState();
    this.store.update({ sizes: mergeSizes(sizes, reports, (id) => tree.nodes.has(id)) });
    this.view.refresh();
  }

  private emitErrors(errors: readonly DataError[]): void {
    for (const error of errors) this.events.emit('dataError', error);
  }
}
