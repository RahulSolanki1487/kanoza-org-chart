import { popoverPosition, resolveDetailBody } from '../details';
import type { DetailBody, PopoverPosition } from '../details';
import type { Connector, LayoutEngine, LayoutResult, PositionedNode } from '../layout';
import type { DetailMode, NodeType, OrgNode, Orientation } from '../types';
import type { Rect, Transform } from '../viewport';
import { ancestorsOf } from './expansion';
import type { ExportFormat } from './ports';
import { hasUnloadedChildren, teamCountOf } from './state';
import type { ChartState, ExportStatus, SearchView } from './state';

/**
 * A visible card. `x` and `y` place it in the stage. `width` and `height` are the space it was given;
 * do not set the height on the card, or it cannot be measured when its content changes.
 */
export interface NodeView extends PositionedNode {
  readonly name: string;
  readonly title: string;
  readonly department: string;
  /** URL, or `''` to show the initials. */
  readonly photo: string;
  /** One or two letters; `?` for a vacancy or a missing name. */
  readonly initials: string;
  readonly type: NodeType;
  /** Direct reports, vacancies included and assistants excluded. */
  readonly teamCount: number;
  /** Whether to show the toggle; without it the node is a leaf and has no `aria-expanded`. */
  readonly expandable: boolean;
  readonly expanded: boolean;
  readonly selected: boolean;
  readonly loading: boolean;
  /** Its children could not be loaded; expanding it tries again. */
  readonly loadFailed: boolean;
  readonly match: boolean;
  /** The one card with `tabindex="0"`; the others have -1 and are reached with the arrow keys. */
  readonly tabbable: boolean;
  /** For `aria-level`; 1 for a root. */
  readonly level: number;
  /** For `aria-posinset`, 1-based in the order of `ChartSnapshot.nodes`. */
  readonly posInSet: number;
  /** For `aria-setsize`. */
  readonly setSize: number;
  /** The whole mapped row, for details. */
  readonly person: OrgNode;
}

/** The details of the selected person, ready to draw. */
export interface DetailsView {
  /** Which container to draw: side panel, popover beside the card, or inside the card. */
  readonly mode: DetailMode;
  readonly id: string;
  readonly person: OrgNode;
  /** The name, or else the id. */
  readonly heading: string;
  /** Title and department; can be `''`. */
  readonly subtitle: string;
  readonly initials: string;
  readonly photo: string;
  readonly body: DetailBody;
  /** Set for a popover only. */
  readonly position: PopoverPosition | null;
}

/** What the result list shows. */
export type SearchStatus = 'closed' | 'busy' | 'error' | 'empty' | 'results';

/** What a wrapper draws. An unchanged snapshot, node or connector keeps its identity. */
export interface ChartSnapshot {
  /** Visible nodes, each manager before its reports. */
  readonly nodes: readonly NodeView[];
  readonly connectors: readonly Connector[];
  /** The box around the chart; it can start at negative coordinates. */
  readonly bounds: Readonly<Rect>;
  /** Pan and zoom of the stage; see `toCssTransform`. */
  readonly transform: Readonly<Transform>;
  readonly orientation: Orientation;
  /** The selected person, also while its card is hidden in a collapsed branch. */
  readonly selected: OrgNode | null;
  readonly search: SearchView;
  readonly searchStatus: SearchStatus;
  /** Text to show in place of results; `''` when there are some or the list is closed. */
  readonly searchMessage: string;
  /** `null` while nothing is selected, or the card a popover or inline view belongs to is hidden. */
  readonly details: DetailsView | null;
  readonly toolbar: boolean;
  /** Whether a dotted line is drawn, so that a legend is needed. */
  readonly legend: boolean;
  readonly exportStatus: ExportStatus;
  /** The choice of the export control. */
  readonly exportFormat: ExportFormat;
}

const SEARCH_MESSAGES: Readonly<Record<SearchStatus, string>> = {
  closed: '',
  busy: 'Searching…',
  error: 'Search failed. Change the text to try again.',
  empty: 'No matches',
  results: '',
};

function searchStatusOf({ open, error, busy, results }: SearchView): SearchStatus {
  if (!open) return 'closed';
  if (error) return 'error';
  if (busy) return 'busy';
  return results.length > 0 ? 'results' : 'empty';
}

function initialsOf({ name, type }: OrgNode): string {
  const words = name.split(/\s+/).filter(Boolean);
  if (type === 'vacant' || words.length === 0) return '?';
  const ends = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  // Spreading splits by code point, so a letter outside the basic plane stays whole.
  return ends.map((word) => [...word][0].toUpperCase()).join('');
}

/** The focused card, its nearest visible manager when it is hidden, or else the first card. */
function tabStopOf({ tree, focusedId }: ChartState, positions: readonly PositionedNode[]): string | undefined {
  const visible = new Set(positions.map(({ id }) => id));
  const wanted = focusedId === null ? [] : [focusedId, ...ancestorsOf(tree, focusedId)];
  return wanted.find((id) => visible.has(id)) ?? positions[0]?.id;
}

const photoOf = ({ failedPhotos }: ChartState, { photo }: OrgNode): string => (failedPhotos.has(photo) ? '' : photo);

function toNodeViews(state: ChartState, positions: readonly PositionedNode[]): NodeView[] {
  const { tree } = state;
  const levels = new Map<string | null, number>([[null, 0]]);
  const placed = new Map<string | null, number>();
  const tabStop = tabStopOf(state, positions);

  return positions.flatMap((position) => {
    const { id } = position;
    const person = tree.nodes.get(id);
    if (!person) return [];
    const parentId = tree.parentOf.get(id) ?? null;
    const level = (levels.get(parentId) ?? 0) + 1;
    const posInSet = (placed.get(parentId) ?? 0) + 1;
    levels.set(id, level);
    placed.set(parentId, posInSet);
    const siblings = parentId === null ? tree.roots : tree.childrenOf.get(parentId);

    return {
      ...position,
      name: person.name,
      title: person.title,
      department: person.department,
      photo: photoOf(state, person),
      initials: initialsOf(person),
      type: person.type,
      teamCount: teamCountOf(tree, person),
      expandable: tree.childrenOf.has(id) || hasUnloadedChildren(state, person),
      expanded: state.expandedIds.has(id),
      selected: state.selectedId === id,
      loading: state.loads.get(id) === 'loading',
      loadFailed: state.loads.get(id) === 'failed',
      match: state.matchIds.has(id),
      tabbable: id === tabStop,
      level,
      posInSet,
      setSize: siblings?.length ?? 1,
      person,
    };
  });
}

type DetailContent = Omit<DetailsView, 'mode' | 'position'>;

function toDetailContent(state: ChartState): DetailContent | null {
  const { tree, selectedId, detailOptions, nativeTemplate } = state;
  const person = selectedId === null ? undefined : tree.nodes.get(selectedId);
  if (!person) return null;
  return {
    id: person.id,
    person,
    heading: person.name || person.id,
    subtitle: [person.title, person.department].filter(Boolean).join(' · '),
    initials: initialsOf(person),
    photo: photoOf(state, person),
    body: resolveDetailBody({ person, tree }, detailOptions, nativeTemplate),
  };
}

type Placement = { readonly position: PopoverPosition | null } | null;

/** Where each mode shows the details; `null` when it cannot, as the card is hidden. */
const PLACEMENTS: Readonly<Record<DetailMode, (state: ChartState, card: PositionedNode | undefined) => Placement>> = {
  panel: () => ({ position: null }),
  inline: (_, card) => (card ? { position: null } : null),
  popover: (state, card) =>
    card ? { position: popoverPosition(card, state.transform, state.viewportSize) } : null,
};

/** Whether two objects of the same type hold the same values. */
export function isShallowEqual<T extends object>(a: T, b: T): boolean {
  const keys = Object.keys(a) as (keyof T)[];
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

const reuse = <T extends object>(previous: T | undefined, next: T): T =>
  previous && isShallowEqual(previous, next) ? previous : next;

/** `next` with equal items, or the whole list, replaced by the previous objects. */
function reuseItems<T extends { readonly id: string }>(previous: readonly T[] = [], next: readonly T[]): readonly T[] {
  const byId = new Map(previous.map((item) => [item.id, item]));
  return reuse(
    previous,
    next.map((item) => reuse(byId.get(item.id), item)),
  );
}

const LAYOUT_KEYS = ['tree', 'expandedIds', 'sizes', 'orientation', 'compact'] as const satisfies (keyof ChartState)[];
const NODE_KEYS = [...LAYOUT_KEYS, 'lazy', 'selectedId', 'focusedId', 'loads', 'matchIds', 'failedPhotos'] as const;
const DETAIL_KEYS = ['tree', 'selectedId', 'detailOptions', 'nativeTemplate', 'failedPhotos'] as const satisfies (keyof ChartState)[];

/** Turns states into snapshots, and runs the layout only when something it depends on changed. */
export function createSnapshotSelector(engine: LayoutEngine): (state: ChartState) => ChartSnapshot {
  let last:
    | { state: ChartState; layout: LayoutResult; content: DetailContent | null; snapshot: ChartSnapshot }
    | undefined;

  return (state) => {
    const previous = last;
    if (previous?.state === state) return previous.snapshot;
    const isSame = (keys: readonly (keyof ChartState)[]): boolean =>
      previous !== undefined && keys.every((key) => previous.state[key] === state[key]);

    const layout = previous && isSame(LAYOUT_KEYS) ? previous.layout : engine.layout(state);
    const old = previous?.snapshot;
    const content = previous && isSame(DETAIL_KEYS) ? previous.content : toDetailContent(state);
    const card = content ? layout.nodes.find((node) => node.id === content.id) : undefined;
    const placement = content && PLACEMENTS[state.detailMode](state, card);
    const position = placement?.position ? reuse(old?.details?.position ?? undefined, placement.position) : null;
    const details = content && placement ? reuse(old?.details ?? undefined, { ...content, mode: state.detailMode, position }) : null;
    const connectors = layout === previous?.layout ? previous.snapshot.connectors : reuseItems(old?.connectors, layout.connectors);
    const searchStatus = searchStatusOf(state.search);

    const snapshot = reuse<ChartSnapshot>(old, {
      nodes: old && isSame(NODE_KEYS) ? old.nodes : reuseItems(old?.nodes, toNodeViews(state, layout.nodes)),
      connectors,
      bounds: reuse(old?.bounds, layout.bounds),
      transform: state.transform,
      orientation: state.orientation,
      selected: state.selectedId === null ? null : (state.tree.nodes.get(state.selectedId) ?? null),
      search: state.search,
      searchStatus,
      searchMessage: SEARCH_MESSAGES[searchStatus],
      details,
      toolbar: state.toolbar,
      legend: connectors.some(({ kind }) => kind === 'dashed'),
      exportStatus: state.exportStatus,
      exportFormat: state.exportFormat,
    });
    last = { state, layout, content, snapshot };
    return snapshot;
  };
}
