import { describe, expect, it } from 'vitest';
import type { OrgRow, OrgTree } from '../types';
import { buildTree, insertRows } from './build-tree';

const row = (id: string, parentId?: string) => ({ id, parentId, name: `Name ${id}` });

/** Ids reached from the roots; repeats would show a node with two places. */
function reachable(tree: OrgTree): string[] {
  const ids = [...tree.roots];
  for (let i = 0; i < ids.length; i++) ids.push(...(tree.childrenOf.get(ids[i]) ?? []));
  return ids;
}

describe('buildTree', () => {
  it('handles no rows', () => {
    const { tree, errors } = buildTree([]);
    expect(tree.roots).toEqual([]);
    expect(errors).toEqual([]);
  });

  it('builds several roots in data order, whatever the row order', () => {
    const { tree, errors } = buildTree([row('b1', 'b'), row('a'), row('b'), row('a2', 'a'), row('a1', 'a')]);
    expect(tree.roots).toEqual(['a', 'b']);
    expect(tree.childrenOf.get('a')).toEqual(['a2', 'a1']);
    expect(tree.childrenOf.has('a1')).toBe(false);
    expect(tree.parentOf.get('b1')).toBe('b');
    expect(tree.parentOf.get('a')).toBeNull();
    expect(errors).toEqual([]);
  });

  it('shows orphans as roots and reports them together', () => {
    const { tree, errors } = buildTree([row('a'), row('x', 'gone'), row('y', 'lost'), row('x1', 'x')]);
    expect(tree.roots).toEqual(['a', 'x', 'y']);
    expect(tree.childrenOf.get('x')).toEqual(['x1']);
    expect(errors).toEqual([{ type: 'orphan', ids: ['x', 'y'] }]);
  });

  it('keeps the first of a duplicate id and reports the id once', () => {
    const { tree, errors } = buildTree([row('a'), { id: 'b', parentId: 'a', name: 'First' }, row('b'), row('b', 'a')]);
    expect(tree.nodes.get('b')?.name).toBe('First');
    expect(tree.childrenOf.get('a')).toEqual(['b']);
    expect(errors).toEqual([{ type: 'duplicate', ids: ['b'] }]);
  });

  it('breaks a self-cycle', () => {
    const { tree, errors } = buildTree([row('a', 'a'), row('b', 'a')]);
    expect(tree.roots).toEqual(['a']);
    expect(tree.childrenOf.get('a')).toEqual(['b']);
    expect(errors).toEqual([{ type: 'cycle', ids: ['a'] }]);
  });

  it('makes the first row of a cycle the root, even when a branch into the cycle comes first', () => {
    // tail -> c -> a -> b -> c; the walk enters at c but a comes first in the data.
    const { tree, errors } = buildTree([row('tail', 'c'), row('a', 'b'), row('b', 'c'), row('c', 'a')]);
    expect(tree.roots).toEqual(['a']);
    expect(errors).toEqual([{ type: 'cycle', ids: ['a', 'b', 'c'] }]);
    expect(reachable(tree).sort()).toEqual(['a', 'b', 'c', 'tail']);
  });

  it('reports separate cycles separately', () => {
    const { tree, errors } = buildTree([row('a', 'b'), row('b', 'a'), row('c', 'd'), row('d', 'c')]);
    expect(tree.roots).toEqual(['a', 'c']);
    expect(errors.map((error) => error.ids)).toEqual([['a', 'b'], ['c', 'd']]);
  });

  it('does not let dotted ids affect the tree', () => {
    const { tree, errors } = buildTree([row('a'), { ...row('b', 'a'), dottedParentIds: 'c,unknown' }, row('c', 'b')]);
    expect(tree.nodes.get('b')?.dottedParentIds).toEqual(['c', 'unknown']);
    expect(reachable(tree)).toEqual(['a', 'b', 'c']);
    expect(errors).toEqual([]);
  });

  it('skips unusable rows without throwing', () => {
    const rows = [null, row('a'), {}, 'text', undefined, { id: {} }] as unknown as OrgRow[];
    const { tree, skippedRows } = buildTree(rows);
    expect([...tree.nodes.keys()]).toEqual(['a']);
    expect(skippedRows).toEqual([0, 2, 3, 4, 5]);
  });

  it('is safe with ids that match Object.prototype members', () => {
    const { tree, errors } = buildTree([row('__proto__'), row('constructor', '__proto__'), row('x', 'toString')]);
    expect(tree.childrenOf.get('__proto__')).toEqual(['constructor']);
    expect(errors).toEqual([{ type: 'orphan', ids: ['x'] }]);
  });

  it('handles a chain and a cycle of 10,000 rows', () => {
    const size = 10_000;
    const chain = Array.from({ length: size }, (_, i) => row(`n${i}`, i === 0 ? undefined : `n${i - 1}`));
    const built = buildTree(chain);
    expect(built.errors).toEqual([]);
    expect(reachable(built.tree)).toHaveLength(size);

    const cyclic = buildTree([row('n0', `n${size - 1}`), ...chain.slice(1)]);
    expect(cyclic.tree.roots).toEqual(['n0']);
    expect(cyclic.errors).toHaveLength(1);
    expect(cyclic.errors[0].ids).toHaveLength(size);
    expect(reachable(cyclic.tree)).toHaveLength(size);
  });
});

describe('insertRows', () => {
  const base = buildTree([row('a'), row('b', 'a')]).tree;

  it('adds loaded children under the default parent and leaves the old tree unchanged', () => {
    const rows = [{ key: 'c' }, { key: 'd', boss: 'c' }];
    const { tree, errors } = insertRows(base, rows, { fields: { id: 'key', parentId: 'boss' }, defaultParentId: 'b' });
    expect(tree.childrenOf.get('b')).toEqual(['c']);
    expect(tree.childrenOf.get('c')).toEqual(['d']);
    expect(errors).toEqual([]);
    expect(base.nodes.size).toBe(2);
    expect(base.childrenOf.has('b')).toBe(false);
  });

  it('merges a path that overlaps loaded nodes without an error', () => {
    const { tree, errors } = insertRows(base, [row('a'), { ...row('b', 'a'), name: 'Other' }, row('c', 'b')]);
    expect(tree.nodes.get('b')).toBe(base.nodes.get('b'));
    expect(reachable(tree)).toEqual(['a', 'b', 'c']);
    expect(errors).toEqual([]);
  });

  it('returns the same tree when nothing is new', () => {
    expect(insertRows(base, [row('b', 'a')]).tree).toBe(base);
  });

  it('attaches an earlier orphan when its parent arrives, and does not report old errors again', () => {
    const before = buildTree([row('x', 'late'), row('y', 'gone'), row('s', 's')]).tree;
    const { tree, errors } = insertRows(before, [row('late')]);
    expect(tree.roots).toEqual(['y', 's', 'late']);
    expect(tree.parentOf.get('x')).toBe('late');
    expect(errors).toEqual([]);
  });

  it('reports duplicates, orphans and cycles that the new rows bring', () => {
    const before = buildTree([row('x', 'late')]).tree;
    const { tree, errors } = insertRows(before, [row('late', 'x'), row('o', 'gone'), row('o')]);
    expect(tree.roots).toEqual(['x', 'o']);
    expect(errors).toEqual([
      { type: 'duplicate', ids: ['o'] },
      { type: 'orphan', ids: ['o'] },
      { type: 'cycle', ids: ['x', 'late'] },
    ]);
  });
});
