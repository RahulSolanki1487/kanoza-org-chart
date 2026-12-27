import type { Connector, LayoutEngine, LayoutResult, PositionedNode } from '../layout';
import type { NodeType, OrgNode, Orientation } from '../types';
import type { Rect, Transform } from '../viewport';
import { hasUnloadedChildren, teamCountOf } from './state';
import type { ChartState } from './state';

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
  readonly match: boolean;
  /** For `aria-level`; 1 for a root. */
  readonly level: number;
  /** For `aria-posinset`, 1-based in the order of `ChartSnapshot.nodes`. */
  readonly posInSet: number;
  /** For `aria-setsize`. */
  readonly setSize: number;
  /** The whole mapped row, for details. */
  readonly person: OrgNode;
}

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
}

function initialsOf({ name, type }: OrgNode): string {
  const words = name.split(/\s+/).filter(Boolean);
  if (type === 'vacant' || words.length === 0) return '?';
  const ends = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  // Spreading splits by code point, so a letter outside the basic plane stays whole.
  return ends.map((word) => [...word][0].toUpperCase()).join('');
}

function toNodeViews(state: ChartState, positions: readonly PositionedNode[]): NodeView[] {
  const { tree } = state;
  const levels = new Map<string | null, number>([[null, 0]]);
  const placed = new Map<string | null, number>();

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
      photo: person.photo,
      initials: initialsOf(person),
      type: person.type,
      teamCount: teamCountOf(tree, person),
      expandable: tree.childrenOf.has(id) || hasUnloadedChildren(state, person),
      expanded: state.expandedIds.has(id),
      selected: state.selectedId === id,
      loading: state.loadingIds.has(id),
      match: state.matchIds.has(id),
      level,
      posInSet,
      setSize: siblings?.length ?? 1,
      person,
    };
  });
}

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
const NODE_KEYS = [...LAYOUT_KEYS, 'lazy', 'selectedId', 'loadingIds', 'matchIds'] as const;

/** Turns states into snapshots, and runs the layout only when something it depends on changed. */
export function createSnapshotSelector(engine: LayoutEngine): (state: ChartState) => ChartSnapshot {
  let last: { state: ChartState; layout: LayoutResult; snapshot: ChartSnapshot } | undefined;

  return (state) => {
    const previous = last;
    if (previous?.state === state) return previous.snapshot;
    const isSame = (keys: readonly (keyof ChartState)[]): boolean =>
      previous !== undefined && keys.every((key) => previous.state[key] === state[key]);

    const layout = previous && isSame(LAYOUT_KEYS) ? previous.layout : engine.layout(state);
    const old = previous?.snapshot;
    const snapshot = reuse<ChartSnapshot>(old, {
      nodes: old && isSame(NODE_KEYS) ? old.nodes : reuseItems(old?.nodes, toNodeViews(state, layout.nodes)),
      connectors: layout === previous?.layout ? previous.snapshot.connectors : reuseItems(old?.connectors, layout.connectors),
      bounds: reuse(old?.bounds, layout.bounds),
      transform: state.transform,
      orientation: state.orientation,
      selected: state.selectedId === null ? null : (state.tree.nodes.get(state.selectedId) ?? null),
    });
    last = { state, layout, snapshot };
    return snapshot;
  };
}
