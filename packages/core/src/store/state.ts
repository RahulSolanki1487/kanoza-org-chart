import type { OrgNode, OrgTree, Orientation } from '../types';
import { buildTree } from '../tree';
import { IDENTITY } from '../viewport';
import type { Size, Transform } from '../viewport';

/** Everything the snapshot is made from. Values are replaced, never changed in place. */
export interface ChartState {
  readonly tree: OrgTree;
  /** Only ids that have loaded children. */
  readonly expandedIds: ReadonlySet<string>;
  readonly selectedId: string | null;
  readonly loadingIds: ReadonlySet<string>;
  /** Search matches. */
  readonly matchIds: ReadonlySet<string>;
  /** Measured card sizes. Kept for collapsed nodes, so that they do not jump when shown again. */
  readonly sizes: ReadonlyMap<string, Readonly<Size>>;
  readonly orientation: Orientation;
  readonly compact: boolean;
  /** Whether children that are not in the tree can be loaded. */
  readonly lazy: boolean;
  readonly transform: Readonly<Transform>;
}

export const createInitialState = (): ChartState => ({
  tree: buildTree([]).tree,
  expandedIds: new Set(),
  selectedId: null,
  loadingIds: new Set(),
  matchIds: new Set(),
  sizes: new Map(),
  orientation: 'vertical',
  compact: false,
  lazy: false,
  transform: IDENTITY,
});

const loadedReports = (tree: OrgTree, id: string): number =>
  (tree.childrenOf.get(id) ?? []).filter((childId) => tree.nodes.get(childId)?.type !== 'assistant').length;

/** Direct reports, vacancies included and assistants excluded; the data's own count while some are not loaded. */
export const teamCountOf = (tree: OrgTree, { id, childCount }: OrgNode): number =>
  Math.max(loadedReports(tree, id), childCount ?? 0);

/** Whether the data claims more reports than are loaded and they can be fetched. */
export const hasUnloadedChildren = ({ tree, lazy }: ChartState, { id, childCount }: OrgNode): boolean =>
  lazy && (childCount ?? 0) > loadedReports(tree, id);
