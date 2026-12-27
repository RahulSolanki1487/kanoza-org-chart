import type { DataError, FieldMap, OrgNode, OrgRow, OrgTree } from '../types';
import { linkNodes } from './link-nodes';
import { mapRow } from './map-row';

export interface TreeResult {
  readonly tree: OrgTree;
  /** Problems found in the rows of this call. */
  readonly errors: readonly DataError[];
  /** Indexes of rows left out because they are not objects or have no usable id. */
  readonly skippedRows: readonly number[];
}

export interface InsertOptions {
  readonly fields?: FieldMap;
  /** Parent for rows that do not state one, such as the node whose children were loaded. */
  readonly defaultParentId?: string;
}

const EMPTY_TREE: OrgTree = { nodes: new Map(), roots: [], parentOf: new Map(), childrenOf: new Map() };

/** Builds the chart's tree. Bad rows are reported in the result and never throw. */
export function buildTree(rows: readonly OrgRow[], fields?: FieldMap): TreeResult {
  return insertRows(EMPTY_TREE, rows, { fields });
}

/**
 * Returns a new tree with the rows added; the given tree is not changed.
 *
 * Rows whose id is already in the tree are ignored without an error, so results may overlap
 * what is loaded. New nodes come after existing siblings. An existing orphan moves under
 * its parent when that parent arrives. When nothing is added, the same tree is returned.
 */
export function insertRows(tree: OrgTree, rows: readonly OrgRow[], options: InsertOptions = {}): TreeResult {
  const { fields, defaultParentId = null } = options;
  const added = new Map<string, OrgNode>();
  const duplicates = new Set<string>();
  const seen = new Set<string>();
  const skippedRows: number[] = [];

  rows.forEach((row, index) => {
    const node = mapRow(row, fields);
    if (node === null) {
      skippedRows.push(index);
      return;
    }
    if (seen.has(node.id)) {
      duplicates.add(node.id);
      return;
    }
    seen.add(node.id);
    if (tree.nodes.has(node.id)) return;
    added.set(node.id, { ...node, declaredParentId: node.declaredParentId ?? defaultParentId });
  });

  const errors: DataError[] = [];
  if (duplicates.size > 0) errors.push({ type: 'duplicate', ids: [...duplicates] });
  if (added.size === 0) return { tree, errors, skippedRows };

  const linked = linkNodes(new Map([...tree.nodes, ...added]));

  // Relinking finds the old problems again. A new one always involves an added node.
  const isAdded = (id: string): boolean => added.has(id);
  const orphans = linked.orphans.filter(isAdded);
  if (orphans.length > 0) errors.push({ type: 'orphan', ids: orphans });
  for (const ids of linked.cycles) {
    if (ids.some(isAdded)) errors.push({ type: 'cycle', ids });
  }
  return { tree: linked.tree, errors, skippedRows };
}
