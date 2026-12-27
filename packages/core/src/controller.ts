import type { LayoutEngine } from './layout';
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
  Scheduler,
  Sizes,
} from './store';
import { buildTree, insertRows } from './tree';
import type { DataError, OrgChartOptions, OrgRow, Orientation } from './types';
import type { ViewportOptions } from './viewport';

export interface ControllerDependencies {
  readonly layoutEngine: LayoutEngine;
  /** Decides when a batch of size reports is applied. */
  readonly scheduler: Scheduler;
  /** Called on `attach` only, so never on a server. */
  readonly createBinding: BindingFactory;
  readonly viewport?: ViewportOptions;
  /** Without one, only the rows in `data` are shown. */
  readonly createDataSource?: DataSourceFactory;
  /** Without one, `exportAs` rejects. */
  readonly exporter?: ChartExporter;
}

/**
 * The chart without its drawing. A wrapper renders `getSnapshot()` after each `subscribe` call,
 * attaches the viewport element, reports card sizes and forwards user input to the actions.
 * Actions ignore ids that are not in the chart.
 */
export class OrgChartController {
  private options: OrgChartOptions = { data: [] };
  private readonly store = new Store<ChartState>(createInitialState());
  private readonly events = new EventHub<ChartEvents>(['dataError']);
  private readonly toSnapshot: (state: ChartState) => ChartSnapshot;
  private readonly view: ViewportSession;
  private readonly sizeBatch: SizeBatch;
  private readonly dataSource: DataSource | undefined;
  private readonly exporter: ChartExporter | undefined;

  constructor(options: OrgChartOptions, dependencies: ControllerDependencies) {
    this.toSnapshot = createSnapshotSelector(dependencies.layoutEngine);
    this.exporter = dependencies.exporter;
    this.sizeBatch = new SizeBatch(dependencies.scheduler, (reports) => this.applySizes(reports));
    this.view = new ViewportSession(dependencies.createBinding, dependencies.viewport ?? {}, (transform) => {
      if (!isShallowEqual(transform, this.store.getState().transform)) this.store.update({ transform });
    });
    this.dataSource = dependencies.createDataSource?.({
      getOptions: () => this.options,
      addRows: (rows, parentId) => this.addRows(rows, parentId),
      setLoading: (id, loading) => this.setLoading(id, loading),
      setMatches: (ids) => this.store.update({ matchIds: new Set(ids) }),
      expand: (ids) => this.setExpanded(ids, true),
      focusNode: (id) => this.focusNode(id),
    });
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
    });

    if (isTurned) this.fit();
    else this.view.refresh();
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

  /** Expands every node whose children are loaded, and fits the chart. */
  expandAll(): void {
    this.setExpanded([...this.store.getState().tree.childrenOf.keys()], true);
    this.fit();
  }

  /** Shows the roots only, and fits the chart. */
  collapseAll(): void {
    this.setExpanded([...this.store.getState().expandedIds], false);
    this.fit();
  }

  /** Selects a node without an event; `null` clears the selection. */
  select(id: string | null): void {
    if (id === null || this.store.getState().tree.nodes.has(id)) this.store.update({ selectedId: id });
  }

  /** The user activated a card: selects it and emits `nodeClick`. */
  nodeClick(id: string): void {
    const person = this.store.getState().tree.nodes.get(id);
    if (!person) return;
    // Inline details may resize the card now, and the chart should not move under the pointer.
    this.view.release();
    this.select(id);
    this.events.emit('nodeClick', { id, person });
  }

  /** Expands the managers above a node and centres it. */
  focusNode(id: string): void {
    const { tree } = this.store.getState();
    if (!tree.nodes.has(id)) return;
    this.setExpanded(ancestorsOf(tree, id), true);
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

  async exportAs(format: ExportFormat): Promise<void> {
    if (!this.exporter) throw new Error('This chart was created without an exporter.');
    await this.exporter({ format, snapshot: this.getSnapshot(), element: this.view.element });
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
    this.store.update({ loadingIds: new Set() });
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
      loadingIds: new Set(),
      matchIds: new Set(),
    };
    return { state, errors };
  }

  private addRows(rows: readonly OrgRow[], parentId?: string): void {
    const { tree, errors } = insertRows(this.store.getState().tree, rows, {
      fields: this.options.fields,
      defaultParentId: parentId,
    });
    this.store.update({ tree });
    this.view.refresh();
    this.emitErrors(errors);
  }

  private setLoading(id: string, loading: boolean): void {
    const { loadingIds } = this.store.getState();
    if (loadingIds.has(id) === loading) return;
    const next = new Set(loadingIds);
    if (loading) next.add(id);
    else next.delete(id);
    this.store.update({ loadingIds: next });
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
