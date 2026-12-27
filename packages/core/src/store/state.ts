import type { DetailBodyOptions } from '../details';
import type { ExportFormat } from './ports';
import type { DetailMode, OrgNode, OrgTree, Orientation } from '../types';
import { buildTree } from '../tree';
import { IDENTITY } from '../viewport';
import type { Size, Transform } from '../viewport';

/** Where the request for a node's children stands. A failed one is made again on the next expand. */
export type LoadStatus = 'loading' | 'loaded' | 'failed';

export interface SearchResult {
  readonly id: string;
  /** The name, or else the title, department or id. */
  readonly label: string;
  /** Title and department; can be `''`. */
  readonly subtitle: string;
}

/** All that a search box draws. An open list that is not busy, failed or filled means "no matches". */
export interface SearchView {
  /** The text as typed. */
  readonly query: string;
  readonly results: readonly SearchResult[];
  /** Index in `results` for `aria-activedescendant`; -1 for none. */
  readonly activeIndex: number;
  readonly open: boolean;
  /** Waiting for a pause in typing or for an answer. */
  readonly busy: boolean;
  /** The search failed; `setQuery` with the same text tries again. */
  readonly error: boolean;
}

/** The last export asked for by `requestExport`. */
export type ExportStatus = 'idle' | 'busy' | 'failed';

/** Everything the snapshot is made from. Values are replaced, never changed in place. */
export interface ChartState {
  readonly tree: OrgTree;
  /** Only ids that have loaded children. */
  readonly expandedIds: ReadonlySet<string>;
  readonly selectedId: string | null;
  /** The card that last had the focus; it may be hidden by now. */
  readonly focusedId: string | null;
  readonly loads: ReadonlyMap<string, LoadStatus>;
  /** Photo URLs that could not be loaded; initials are shown for them. */
  readonly failedPhotos: ReadonlySet<string>;
  /** Search matches. */
  readonly matchIds: ReadonlySet<string>;
  readonly search: SearchView;
  /** Measured card sizes. Kept for collapsed nodes, so that they do not jump when shown again. */
  readonly sizes: ReadonlyMap<string, Readonly<Size>>;
  readonly orientation: Orientation;
  readonly compact: boolean;
  /** Whether children that are not in the tree can be loaded. */
  readonly lazy: boolean;
  readonly transform: Readonly<Transform>;
  /** Size of the attached viewport element; zero without one. */
  readonly viewportSize: Readonly<Size>;
  readonly detailMode: DetailMode;
  readonly detailOptions: DetailBodyOptions;
  /** Whether the wrapper was given a native detail template. */
  readonly nativeTemplate: boolean;
  readonly toolbar: boolean;
  readonly exportStatus: ExportStatus;
  readonly exportFormat: ExportFormat;
}

export const createInitialState = (): ChartState => ({
  tree: buildTree([]).tree,
  expandedIds: new Set(),
  selectedId: null,
  focusedId: null,
  loads: new Map(),
  failedPhotos: new Set(),
  matchIds: new Set(),
  search: { query: '', results: [], activeIndex: -1, open: false, busy: false, error: false },
  sizes: new Map(),
  orientation: 'vertical',
  compact: false,
  lazy: false,
  transform: IDENTITY,
  viewportSize: { width: 0, height: 0 },
  detailMode: 'panel',
  detailOptions: {},
  nativeTemplate: false,
  toolbar: true,
  exportStatus: 'idle',
  exportFormat: 'png',
});

const loadedReports = (tree: OrgTree, id: string): number =>
  (tree.childrenOf.get(id) ?? []).filter((childId) => tree.nodes.get(childId)?.type !== 'assistant').length;

/** Direct reports, vacancies included and assistants excluded; the data's own count while some are not loaded. */
export const teamCountOf = (tree: OrgTree, { id, childCount }: OrgNode): number =>
  Math.max(loadedReports(tree, id), childCount ?? 0);

/** Whether the data claims more reports than are loaded and they can be fetched. Once fetched, the claim no longer counts. */
export const hasUnloadedChildren = ({ tree, lazy, loads }: ChartState, { id, childCount }: OrgNode): boolean =>
  lazy && loads.get(id) !== 'loaded' && (childCount ?? 0) > loadedReports(tree, id);
