import { insertRows, mapRow } from '../tree';
import type { DataError, FieldMap, OrgTree, SearchPath } from '../types';

/**
 * Adds a root-to-match path to the tree. Nodes that are already loaded stay as they are, and a row
 * that does not state its parent goes under the row before it.
 */
export function mergePath(
  tree: OrgTree,
  path: SearchPath,
  fields?: FieldMap,
): { readonly tree: OrgTree; readonly errors: readonly DataError[] } {
  const errors: DataError[] = [];
  let merged = tree;
  let previousId: string | undefined;
  for (const row of path) {
    const result = insertRows(merged, [row], { fields, defaultParentId: previousId });
    merged = result.tree;
    errors.push(...result.errors);
    previousId = mapRow(row, fields)?.id ?? previousId;
  }
  return { tree: merged, errors };
}
