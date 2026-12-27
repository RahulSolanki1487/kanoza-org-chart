import type { OrgNode, OrgTree } from '../types';

export interface LinkResult {
  readonly tree: OrgTree;
  readonly orphans: readonly string[];
  readonly cycles: readonly (readonly string[])[];
}

/** Resolves declared parents into an acyclic forest. Iterative, so depth is not limited by the call stack. */
export function linkNodes(nodes: ReadonlyMap<string, OrgNode>): LinkResult {
  const parentOf = new Map<string, string | null>();
  const orphans: string[] = [];
  for (const { id, declaredParentId } of nodes.values()) {
    const known = declaredParentId !== null && nodes.has(declaredParentId);
    if (declaredParentId !== null && !known) orphans.push(id);
    parentOf.set(id, known ? declaredParentId : null);
  }

  const cycles = findCycles(parentOf);
  for (const cycle of cycles) parentOf.set(cycle[0], null);

  const roots: string[] = [];
  const childrenOf = new Map<string, string[]>();
  for (const [id, parentId] of parentOf) {
    if (parentId === null) {
      roots.push(id);
      continue;
    }
    const siblings = childrenOf.get(parentId);
    if (siblings) siblings.push(id);
    else childrenOf.set(parentId, [id]);
  }

  return { tree: { nodes, roots, parentOf, childrenOf }, orphans, cycles };
}

/** Each cycle once, in parent-link order, starting at its first member in map order. */
function findCycles(parentOf: ReadonlyMap<string, string | null>): string[][] {
  const order = new Map([...parentOf.keys()].map((id, index) => [id, index]));
  const position = (id: string): number => order.get(id) ?? 0;
  const visited = new Set<string>();
  const cycles: string[][] = [];

  for (const start of parentOf.keys()) {
    const path = new Set<string>();
    let current: string | null = start;
    while (current !== null && !visited.has(current)) {
      visited.add(current);
      path.add(current);
      current = parentOf.get(current) ?? null;
    }
    // Reaching a node of this same walk closes a cycle; reaching one of an earlier walk does not.
    if (current === null || !path.has(current)) continue;

    const walk = [...path];
    const members = walk.slice(walk.indexOf(current));
    const first = members.reduce((best, id) => (position(id) < position(best) ? id : best));
    const offset = members.indexOf(first);
    cycles.push([...members.slice(offset), ...members.slice(0, offset)]);
  }
  return cycles;
}
