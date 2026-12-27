import type { OrgTree } from '../types';

/** The managers to expand so that `depth` levels are visible. */
function expandToDepth({ roots, childrenOf }: OrgTree, depth: number): Set<string> {
  const expanded = new Set<string>();
  let level = roots;
  for (let shown = 1; shown < depth && level.length > 0; shown++) {
    const managers = level.filter((id) => childrenOf.has(id));
    for (const id of managers) expanded.add(id);
    level = managers.flatMap((id) => childrenOf.get(id) ?? []);
  }
  return expanded;
}

/**
 * The expanded nodes after the data changed from `previous` to `next`. Managers in both keep their
 * state; new ones follow `initialDepth`, which shows all levels when it is not given.
 */
export function carryExpansion(
  previous: OrgTree,
  expandedIds: ReadonlySet<string>,
  next: OrgTree,
  initialDepth = Infinity,
): ReadonlySet<string> {
  const initial = expandToDepth(next, initialDepth);
  const isExpanded = (id: string): boolean => (previous.childrenOf.has(id) ? expandedIds : initial).has(id);
  return new Set([...next.childrenOf.keys()].filter(isExpanded));
}

/** The managers above a node, nearest first. */
export function ancestorsOf({ parentOf }: OrgTree, id: string): string[] {
  const ancestors: string[] = [];
  for (let parent = parentOf.get(id); parent; parent = parentOf.get(parent)) ancestors.push(parent);
  return ancestors;
}
