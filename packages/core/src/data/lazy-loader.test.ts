import { describe, expect, it, vi } from 'vitest';
import { createLazyApi, demoFields, lazyRows } from '../../../../demos/shared';
import { createLazyLoader, createOrgChartController } from '../index';
import type { LazyLoaderLimits, OrgChartOptions, OrgRow } from '../index';

/** Lets promise callbacks run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A `loadChildren` whose requests are answered by hand, in any order. */
function manualLoads() {
  const requests: { id: string; resolve: (rows: readonly OrgRow[]) => void; reject: (error: Error) => void }[] = [];
  const loadChildren = vi.fn(
    (id: string) => new Promise<readonly OrgRow[]>((resolve, reject) => requests.push({ id, resolve, reject })),
  );
  return { requests, loadChildren };
}

function setup(options: Partial<OrgChartOptions>, limits?: Partial<LazyLoaderLimits>) {
  const chart = createOrgChartController(
    { data: [{ id: 'a', childCount: 2 }], ...options },
    { createDataSource: (target) => createLazyLoader(target, limits) },
  );
  const node = (id: string) => chart.getSnapshot().nodes.find((candidate) => candidate.id === id);
  const ids = () => chart.getSnapshot().nodes.map(({ id }) => id);
  return { chart, node, ids };
}

const children = [{ id: 'b' }, { id: 'c' }];

describe('expanding a node', () => {
  it('loads once for a double expand, and not again later', async () => {
    const { requests, loadChildren } = manualLoads();
    const { chart, node, ids } = setup({ loadChildren });
    chart.toggle('a');
    chart.toggle('a');
    expect(loadChildren).toHaveBeenCalledTimes(1);
    expect(node('a')).toMatchObject({ loading: true, expanded: false });
    requests[0].resolve(children);
    await settle();
    expect(ids()).toEqual(['a', 'b', 'c']);
    expect(node('a')).toMatchObject({ loading: false, expanded: true });
    chart.toggle('a');
    chart.toggle('a');
    expect(loadChildren).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['rejects', () => Promise.reject(new Error('offline'))],
    ['throws', () => { throw new Error('offline'); }],
    ['gives no array', () => Promise.resolve(undefined as unknown as OrgRow[])],
  ])('can be retried when the loader %s', async (_, fail) => {
    const loadChildren = vi.fn<(id: string) => Promise<readonly OrgRow[]>>(async () => children);
    loadChildren.mockImplementationOnce(fail);
    const { chart, node, ids } = setup({ loadChildren });
    chart.toggle('a');
    await settle();
    expect(node('a')).toMatchObject({ loading: false, loadFailed: true, expandable: true, expanded: false });
    chart.toggle('a');
    expect(node('a')).toMatchObject({ loading: true, loadFailed: false });
    await settle();
    expect(ids()).toEqual(['a', 'b', 'c']);
  });

  it('shows a leaf when there were no children after all', async () => {
    const { chart, node } = setup({ loadChildren: async () => [] });
    chart.toggle('a');
    await settle();
    expect(node('a')).toMatchObject({ loading: false, expandable: false });
  });

  it('completes a partly loaded node without opening it again', async () => {
    const { requests, loadChildren } = manualLoads();
    const { chart, ids } = setup({ data: [{ id: 'a', childCount: 2 }, { id: 'b', parentId: 'a' }], initialDepth: 1, loadChildren });
    chart.toggle('a');
    expect(ids()).toEqual(['a', 'b']);
    chart.toggle('a');
    requests[0].resolve(children);
    await settle();
    expect(ids()).toEqual(['a']);
    chart.toggle('a');
    expect(ids()).toEqual(['a', 'b', 'c']);
  });

  it.each(['setData', 'destroy'] as const)('drops answers after %s', async (action) => {
    const { requests, loadChildren } = manualLoads();
    const { chart, node, ids } = setup({ loadChildren });
    chart.toggle('a');
    if (action === 'setData') chart.setData([{ id: 'a', childCount: 1 }]);
    else chart.destroy();
    expect(node('a')?.loading).toBe(false);
    chart.toggle('a');
    requests[0].resolve(children);
    await settle();
    expect(ids()).toEqual(['a']);
    expect(node('a')?.loading).toBe(true);
    requests[1].resolve([{ id: 'new' }]);
    await settle();
    expect(ids()).toEqual(['a', 'new']);
  });
});

describe('expandAll', () => {
  it('loads and shows all levels of the demo data', async () => {
    const { loadChildren } = createLazyApi(async () => {});
    const { chart, ids } = setup({ data: lazyRows, fields: demoFields, loadChildren });
    chart.expandAll();
    await settle();
    expect(ids().sort()).toEqual(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9']);
  });

  it('stops at its limit, and goes on when called again', async () => {
    const loadChildren = vi.fn(async (id: string) => [{ id: `${id}x`, childCount: 1 }]);
    const { chart } = setup({ data: [{ id: 'a', childCount: 1 }], loadChildren }, { maxRequests: 3 });
    chart.expandAll();
    await settle();
    expect(loadChildren).toHaveBeenCalledTimes(3);
    chart.expandAll();
    await settle();
    expect(loadChildren).toHaveBeenCalledTimes(6);
  });

  it('limits parallel requests and tries a failing node once', async () => {
    const { requests, loadChildren } = manualLoads();
    const data = ['a', 'b', 'c'].map((id) => ({ id, childCount: 1 }));
    const { chart, node } = setup({ data, loadChildren }, { concurrency: 2 });
    chart.expandAll();
    expect(requests.map(({ id }) => id)).toEqual(['a', 'b']);
    requests[0].reject(new Error('offline'));
    await settle();
    expect(requests.map(({ id }) => id)).toEqual(['a', 'b', 'c']);
    requests[1].resolve([]);
    requests[2].resolve([]);
    await settle();
    expect(requests).toHaveLength(3);
    expect(node('a')?.loadFailed).toBe(true);
  });

  it('ends at collapseAll', async () => {
    const { requests, loadChildren } = manualLoads();
    const { chart, ids } = setup({ loadChildren });
    chart.expandAll();
    chart.collapseAll();
    requests[0].resolve([{ id: 'b', childCount: 1 }]);
    await settle();
    expect(ids()).toEqual(['a']);
    expect(requests).toHaveLength(1);
  });
});
