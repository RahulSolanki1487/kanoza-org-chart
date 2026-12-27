import { describe, expect, it } from 'vitest';
import { buildTree } from '../tree';
import type { Orientation, OrgTree } from '../types';
import type { Point, Rect, Size } from '../viewport/math';
import { createFlextreeLayoutEngine } from './flextree-engine';
import { LAYOUT_SPACING } from './spacing';
import type { LayoutInput, LayoutResult, PositionedNode } from './types';

interface Row {
  id: string;
  parentId?: string;
  type?: string;
  dottedParentIds?: string;
}

const engine = createFlextreeLayoutEngine();
const ORIENTATIONS: Orientation[] = ['vertical', 'horizontal'];
const MODES = ORIENTATIONS.flatMap((orientation) => [false, true].map((compact) => ({ orientation, compact })));

const treeOf = (rows: Row[]): OrgTree => buildTree(rows).tree;

function run(tree: OrgTree, input: Partial<LayoutInput> = {}): LayoutResult {
  return engine.layout({ tree, expandedIds: new Set(tree.nodes.keys()), ...input });
}

function box(result: LayoutResult, id: string): PositionedNode {
  const node = result.nodes.find((candidate) => candidate.id === id);
  if (!node) throw new Error(`${id} is not laid out`);
  return node;
}

const centre = (r: Rect): Point => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });

const pointsOf = (path: string): Point[] =>
  [...path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(([, x, y]) => ({ x: Number(x), y: Number(y) }));

/** Overlap by more than rounding noise, on both axes. */
function overlaps(a: Rect, b: Rect): boolean {
  const eps = 0.02;
  return (
    a.x + a.width > b.x + eps && b.x + b.width > a.x + eps && a.y + a.height > b.y + eps && b.y + b.height > a.y + eps
  );
}

function overlapping(nodes: readonly PositionedNode[]): string[] {
  return nodes.flatMap((a, i) => nodes.slice(i + 1).flatMap((b) => (overlaps(a, b) ? [`${a.id}/${b.id}`] : [])));
}

/** Solid line segments that run through a box. */
function crossings({ nodes, connectors }: LayoutResult): string[] {
  const found: string[] = [];
  for (const { id, path } of connectors.filter(({ kind }) => kind === 'solid')) {
    const points = pointsOf(path);
    points.slice(1).forEach((b, i) => {
      const a = points[i];
      const line = {
        x: Math.min(a.x, b.x) - 0.05,
        y: Math.min(a.y, b.y) - 0.05,
        width: Math.abs(a.x - b.x) + 0.1,
        height: Math.abs(a.y - b.y) + 0.1,
      };
      // The ends touch their own boxes, so boxes are shrunk a little.
      for (const n of nodes) {
        const inner = { x: n.x + 1, y: n.y + 1, width: n.width - 2, height: n.height - 2 };
        if (overlaps(line, inner)) found.push(`${id} through ${n.id}`);
      }
    });
  }
  return found;
}

/** Repeatable pseudo-random numbers in [0, 1). */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

function randomChart(seed: number, count: number, assistants: 'leaves' | 'any') {
  const next = random(seed);
  const rows: Row[] = [];
  const parents: string[] = [];
  for (let i = 0; i < count; i++) {
    const id = `n${i}`;
    const isRoot = i === 0 || next() < 0.02;
    const type = !isRoot && next() < 0.15 ? 'assistant' : 'person';
    rows.push({ id, type, parentId: isRoot ? undefined : parents[Math.floor(next() * parents.length)] });
    if (type === 'person' || assistants === 'any') parents.push(id);
  }
  const sizes = new Map<string, Size>(
    rows.map(({ id }) => [id, { width: 120 + next() * 200, height: 40 + next() * 260 }]),
  );
  return { tree: treeOf(rows), sizes };
}

describe('flextree layout engine', () => {
  it('gives an empty result for an empty tree', () => {
    expect(run(treeOf([]))).toEqual({ nodes: [], connectors: [], bounds: { x: 0, y: 0, width: 0, height: 0 } });
  });

  it('uses the default size until a node is measured', () => {
    const tree = treeOf([{ id: 'a' }, { id: 'b', parentId: 'a' }]);
    const result = run(tree, { sizes: new Map([['b', { width: 220, height: 130 }]]) });
    expect(box(result, 'a')).toMatchObject({ width: 200, height: 84 });
    expect(box(result, 'b')).toMatchObject({ width: 220, height: 130 });
  });

  it('shows only the children of expanded nodes', () => {
    const tree = treeOf([{ id: 'a' }, { id: 'b', parentId: 'a' }, { id: 'c', parentId: 'b' }]);
    const ids = (...expanded: string[]) => run(tree, { expandedIds: new Set(expanded) }).nodes.map(({ id }) => id);
    expect(ids()).toEqual(['a']);
    expect(ids('a')).toEqual(['a', 'b']);
    // An expanded node under a collapsed one stays hidden.
    expect(ids('b', 'unknown')).toEqual(['a']);
  });

  it('puts reports below a centred manager, or to its right when horizontal', () => {
    const tree = treeOf([{ id: 'a' }, { id: 'b', parentId: 'a' }, { id: 'c', parentId: 'a' }]);
    const vertical = run(tree);
    expect(box(vertical, 'a')).toEqual({ id: 'a', x: -100, y: 0, width: 200, height: 84 });
    expect(box(vertical, 'b')).toMatchObject({ x: -210, y: 132 });
    expect(box(vertical, 'c')).toMatchObject({ x: 10, y: 132 });
    expect(vertical.bounds).toEqual({ x: -210, y: 0, width: 420, height: 216 });
    expect(vertical.connectors[0]).toMatchObject({
      kind: 'solid',
      fromId: 'a',
      toId: 'b',
      path: 'M0,84L0,108L-110,108L-110,132',
    });

    const horizontal = run(tree, { orientation: 'horizontal' });
    expect(box(horizontal, 'b')).toMatchObject({ x: 248, y: -94, width: 200, height: 84 });
    expect(box(horizontal, 'c')).toMatchObject({ x: 248, y: 10 });
    expect(horizontal.connectors[0].path).toBe('M200,0L224,0L224,-52L248,-52');
  });

  it('places several roots side by side without a line between them', () => {
    const tree = treeOf([{ id: 'a' }, { id: 'b' }, { id: 'b1', parentId: 'b' }]);
    const result = run(tree);
    expect(box(result, 'a').y).toBe(box(result, 'b').y);
    expect(box(result, 'b').x).toBeGreaterThan(box(result, 'a').x + 200);
    expect(result.connectors.map(({ fromId, toId }) => [fromId, toId])).toEqual([['b', 'b1']]);
  });

  it('puts assistants beside the manager and reports below all of them', () => {
    const tree = treeOf([
      { id: 'm' },
      { id: 'r1', parentId: 'm' },
      ...['a1', 'a2', 'a3'].map((id) => ({ id, parentId: 'm', type: 'assistant' })),
      { id: 'r2', parentId: 'm' },
    ]);
    const result = run(tree);
    const manager = box(result, 'm');
    expect(box(result, 'a1')).toMatchObject({ x: manager.x + 200 + LAYOUT_SPACING.assistant, y: manager.y });
    expect(box(result, 'a2')).toMatchObject({ x: manager.x - 200 - LAYOUT_SPACING.assistant, y: manager.y });
    expect(box(result, 'a3')).toMatchObject({ x: box(result, 'a1').x, y: 84 + LAYOUT_SPACING.sibling });
    expect(box(result, 'r1').y).toBe(box(result, 'a3').y + 84 + LAYOUT_SPACING.level);
    expect((centre(box(result, 'r1')).x + centre(box(result, 'r2')).x) / 2).toBeCloseTo(centre(manager).x);
    expect(result.nodes.map(({ id }) => id)).toEqual(['m', 'a1', 'a2', 'a3', 'r1', 'r2']);
    expect(crossings(result)).toEqual([]);
  });

  it('keeps the reports of an assistant below that assistant', () => {
    const tree = treeOf([
      { id: 'm' },
      { id: 'a', parentId: 'm', type: 'assistant' },
      { id: 'x', parentId: 'a' },
      { id: 'r', parentId: 'm' },
    ]);
    const result = run(tree);
    expect(centre(box(result, 'x')).x).toBeCloseTo(centre(box(result, 'a')).x);
    expect(box(result, 'x').y).toBeGreaterThan(box(result, 'a').y + 84);
    expect(box(result, 'r').y).toBeGreaterThan(box(result, 'x').y + 84);
  });

  it('stacks reports in compact mode only while none of them shows children', () => {
    const tree = treeOf([
      { id: 'm' },
      ...['a', 'b', 'c'].map((id) => ({ id, parentId: 'm' })),
      { id: 'a1', parentId: 'a' },
    ]);
    const stacked = run(tree, { compact: true, expandedIds: new Set(['m']) });
    const [a, b, c] = ['a', 'b', 'c'].map((id) => box(stacked, id));
    expect([b.x, c.x]).toEqual([a.x, a.x]);
    expect([b.y - a.y, c.y - b.y]).toEqual([84 + LAYOUT_SPACING.sibling, 84 + LAYOUT_SPACING.sibling]);
    expect(crossings(stacked)).toEqual([]);

    const spread = run(tree, { compact: true, expandedIds: new Set(['m', 'a']) });
    expect(box(spread, 'b').y).toBe(box(spread, 'a').y);
  });

  it.each(MODES)('never overlaps boxes of mixed sizes ($orientation, compact $compact)', (mode) => {
    for (let seed = 1; seed <= 40; seed++) {
      const { tree, sizes } = randomChart(seed, 80, 'any');
      const { nodes } = run(tree, { ...mode, sizes });
      expect(nodes).toHaveLength(80);
      expect(overlapping(nodes)).toEqual([]);
    }
  });

  it.each(MODES)('never draws a solid line through a box ($orientation, compact $compact)', (mode) => {
    for (let seed = 1; seed <= 40; seed++) {
      const { tree, sizes } = randomChart(seed, 80, 'leaves');
      expect(crossings(run(tree, { ...mode, sizes }))).toEqual([]);
    }
  });

  it.each(MODES)('has bounds around every box and line ($orientation, compact $compact)', (mode) => {
    const { tree, sizes } = randomChart(7, 60, 'any');
    const { nodes, connectors, bounds } = run(tree, { ...mode, sizes });
    const corners = nodes.flatMap((n) => [n, { x: n.x + n.width, y: n.y + n.height }]);
    for (const { x, y } of [...corners, ...connectors.flatMap(({ path }) => pointsOf(path))]) {
      expect(x).toBeGreaterThanOrEqual(bounds.x - 0.01);
      expect(y).toBeGreaterThanOrEqual(bounds.y - 0.01);
      expect(x).toBeLessThanOrEqual(bounds.x + bounds.width + 0.01);
      expect(y).toBeLessThanOrEqual(bounds.y + bounds.height + 0.01);
    }
  });

  describe('dotted lines', () => {
    const rows = (dottedParentIds?: string): Row[] => [
      { id: 'a' },
      { id: 'b' },
      { id: 'a1', parentId: 'a', dottedParentIds },
      { id: 'b1', parentId: 'b' },
    ];
    const dashed = (dottedParentIds: string, input?: Partial<LayoutInput>) =>
      run(treeOf(rows(dottedParentIds)), input).connectors.filter(({ kind }) => kind === 'dashed');

    it.each(MODES)('move no node ($orientation, compact $compact)', (mode) => {
      const plain = run(treeOf(rows()), mode);
      const dotted = run(treeOf(rows('b,b1')), mode);
      expect(dotted.nodes).toEqual(plain.nodes);
      expect(dotted.connectors.length).toBe(plain.connectors.length + 2);
    });

    it('run as a curve from the dotted-line manager to the report', () => {
      const [connector] = dashed('b');
      expect(connector).toMatchObject({ fromId: 'b', toId: 'a1' });
      expect(connector.path).toMatch(/^M[^C]+C[^C]+$/);
    });

    it('skip managers that are not loaded, not visible or already the solid-line manager', () => {
      expect(dashed('missing,a')).toEqual([]);
      expect(dashed('b1', { expandedIds: new Set(['a']) })).toEqual([]);
    });
  });

  it.each(MODES)('lays out 200 nodes quickly ($orientation, compact $compact)', (mode) => {
    const { tree, sizes } = randomChart(3, 200, 'leaves');
    const start = performance.now();
    run(tree, { ...mode, sizes });
    expect(performance.now() - start).toBeLessThan(500); // generous: shared machines vary
  });

  it('handles a reporting line 500 levels deep', () => {
    const rows = Array.from({ length: 500 }, (_, i) => ({ id: `${i}`, parentId: i > 0 ? `${i - 1}` : undefined }));
    expect(run(treeOf(rows)).nodes).toHaveLength(500);
  });
});
