import { describe, expect, it, vi } from 'vitest';
import { createLazyApi, demoFields, lazyRows, sampleRows } from '../../../../demos/shared';
import { createOrgChartController } from '../index';
import type { OrgChartOptions, SearchPath } from '../index';
import { buildTree } from '../tree';
import { mergePath } from './merge-path';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(options: Partial<OrgChartOptions> = {}) {
  let pending: (() => void) | null = null;
  const chart = createOrgChartController(
    { data: sampleRows, fields: demoFields, ...options },
    {
      searchDebounce: (task) => {
        pending = task;
        return () => {
          if (pending === task) pending = null;
        };
      },
    },
  );
  /** Ends the pause in typing. */
  const pause = () => {
    const task = pending;
    pending = null;
    task?.();
  };
  const type = async (query: string) => {
    chart.setQuery(query);
    pause();
    await settle();
  };
  const search = () => chart.getSnapshot().search;
  const found = () => search().results.map(({ id }) => id);
  const node = (id: string) => chart.getSnapshot().nodes.find((candidate) => candidate.id === id);
  const matches = () => chart.getSnapshot().nodes.filter(({ match }) => match).map(({ id }) => id);
  return { chart, pause, type, search, found, node, matches };
}

/** A `searchNodes` whose requests are answered by hand. */
function manualSearch() {
  const answers = new Map<string, { resolve: (paths: SearchPath[]) => void; reject: (error: Error) => void }>();
  const searchNodes = vi.fn(
    (query: string) => new Promise<SearchPath[]>((resolve, reject) => answers.set(query, { resolve, reject })),
  );
  return { answers, searchNodes };
}

const plain = { data: [{ id: 'a', name: 'Ann' }], fields: undefined };

describe('local search', () => {
  it('finds name, title and department, names first and without accents', async () => {
    const data = [
      { id: '1', name: 'Zoe', title: 'Novak liaison' },
      { id: '2', name: 'Clara Novák', department: 'Sales' },
      { id: '3', name: 'Novak Djuric' },
      { id: '4', title: 'Clerk', department: 'Legal' },
    ];
    const { type, found, search } = setup({ data, fields: undefined });
    await type(' NOVAK ');
    expect(found()).toEqual(['3', '2', '1']);
    expect(search()).toMatchObject({ query: ' NOVAK ', open: true, busy: false, error: false, activeIndex: 0 });
    await type('sales clara');
    expect(search().results).toEqual([{ id: '2', label: 'Clara Novák', subtitle: 'Sales' }]);
    await type('legal');
    expect(search().results).toEqual([{ id: '4', label: 'Clerk', subtitle: 'Legal' }]);
    await type('nobody');
    expect(search()).toMatchObject({ results: [], activeIndex: -1, open: true, busy: false });
  });

  it('expands to the chosen match, highlights it and keeps that after closing', async () => {
    const { chart, type, node, matches, search } = setup({ initialDepth: 1 });
    expect(node('E9')).toBeUndefined();
    await type(sampleRows.find((row) => row.emp_id === 'E9')!.full_name);
    chart.chooseResult();
    expect(node('E9')).toBeDefined();
    expect(matches()).toEqual(['E9']);
    expect(search().open).toBe(false);
    chart.closeSearch();
    expect(matches()).toEqual(['E9']);
    chart.setQuery('');
    expect(matches()).toEqual([]);
  });

  it('moves the active result around the ends, and reopens a closed list', async () => {
    const data = ['1', '2', '3'].map((id) => ({ id, name: `Ann ${id}` }));
    const { chart, type, search, matches } = setup({ data, fields: undefined });
    await type('ann');
    chart.moveActive(-1);
    expect(search().activeIndex).toBe(2);
    chart.moveActive(1);
    expect(search().activeIndex).toBe(0);
    expect(matches()).toEqual(['1', '2', '3']);
    chart.closeSearch();
    expect(search()).toMatchObject({ open: false, query: 'ann' });
    expect(matches()).toEqual([]);
    chart.moveActive(1);
    expect(search()).toMatchObject({ open: true, activeIndex: 0 });
    chart.chooseResult('2');
    expect(matches()).toEqual(['2']);
  });

  it('searches again when the data is replaced while the list is open', async () => {
    const { chart, type, pause, found } = setup(plain);
    await type('ann');
    chart.setData([{ id: 'b', name: 'Annika' }]);
    expect(found()).toEqual([]);
    pause();
    await settle();
    expect(found()).toEqual(['b']);
    chart.closeSearch();
    chart.setData([]);
    expect(found()).toEqual([]);
  });
});

describe('searchNodes', () => {
  it('waits for a pause, and asks once per query', async () => {
    const searchNodes = vi.fn(async () => []);
    const { chart, type, pause, search } = setup({ ...plain, searchNodes });
    chart.setQuery('a');
    chart.setQuery('an');
    expect(search()).toMatchObject({ open: true, busy: true });
    expect(searchNodes).not.toHaveBeenCalled();
    pause();
    await type('ann');
    await type('an ');
    expect(searchNodes.mock.calls).toEqual([['an'], ['ann']]);
  });

  it('ignores answers that come late', async () => {
    const { answers, searchNodes } = manualSearch();
    const { chart, type, search, found } = setup({ ...plain, searchNodes });
    await type('a');
    await type('b');
    answers.get('b')!.resolve([[{ id: 'b' }]]);
    await settle();
    answers.get('a')!.resolve([[{ id: 'a' }]]);
    await settle();
    expect(found()).toEqual(['b']);

    await type('c');
    chart.closeSearch();
    answers.get('c')!.resolve([[{ id: 'c' }]]);
    await settle();
    expect(search()).toMatchObject({ open: false, busy: false, results: [] });
  });

  it('reports a failure and retries', async () => {
    const searchNodes = vi.fn(async (): Promise<SearchPath[]> => [[{ id: 'a' }]]);
    searchNodes.mockRejectedValueOnce(new Error('offline'));
    const { type, search, found } = setup({ ...plain, searchNodes });
    await type('a');
    expect(search()).toMatchObject({ open: true, busy: false, error: true, results: [] });
    await type('a');
    expect(search().error).toBe(false);
    expect(found()).toEqual(['a']);
  });

  it('leaves out unusable and repeated paths', async () => {
    const searchNodes = async () => [[], [{}], null, [{ id: 'a' }], [{ id: 'a' }]] as unknown as SearchPath[];
    const { type, found } = setup({ ...plain, searchNodes });
    await type('a');
    expect(found()).toEqual(['a']);
  });

  it('merges the path into the loaded nodes and loads the rest of each team', async () => {
    const api = createLazyApi(async () => {});
    const loadChildren = vi.fn(api.loadChildren);
    const { chart, type, node, matches, found } = setup({ data: lazyRows, searchNodes: api.searchNodes, loadChildren });
    const errors = vi.fn();
    chart.on('dataError', errors);
    await type('clara');
    expect(found()).toEqual(['L8']);
    expect(node('L5')).toBeUndefined();
    chart.chooseResult('L8');
    expect(node('L8')).toBeDefined();
    expect(matches()).toEqual(['L8']);
    await settle();
    expect(loadChildren.mock.calls.map(([id]) => id).sort()).toEqual(['L3', 'L5']);
    expect(node('L6')).toBeDefined();
    expect(node('L9')).toBeDefined();
    expect(node('L3')?.loading).toBe(false);
    expect(errors).not.toHaveBeenCalled();
  });

  it('empties the box on destroy', async () => {
    const { answers, searchNodes } = manualSearch();
    const { chart, type, search } = setup({ ...plain, searchNodes });
    await type('a');
    chart.destroy();
    answers.get('a')!.resolve([[{ id: 'a' }]]);
    await settle();
    expect(search()).toMatchObject({ query: '', open: false, busy: false, results: [] });
  });
});

it('links path rows without parent ids in order, below loaded nodes', () => {
  const { tree } = buildTree([{ id: 'a' }, { id: 'b', parentId: 'a' }]);
  const merged = mergePath(tree, [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }]);
  expect([...merged.tree.parentOf]).toEqual([['a', null], ['b', 'a'], ['c', 'b'], ['d', 'c']]);
  expect(merged.errors).toEqual([]);
  expect(merged.tree.nodes.get('a')).toBe(tree.nodes.get('a'));
});
