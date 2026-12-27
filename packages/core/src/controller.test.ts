import { describe, expect, it, vi } from 'vitest';
import { demoFields, generateRows, lazyRows, sampleRows } from '../../../demos/shared';
import { createOrgChartController } from './index';
import type { ControllerDependencies, DataTarget, OrgChartOptions, Transform, ViewportBinding } from './index';
import { createFlextreeLayoutEngine } from './layout';

function manualScheduler() {
  const tasks = new Set<() => void>();
  return {
    tasks,
    schedule: (task: () => void) => {
      tasks.add(task);
      return () => tasks.delete(task);
    },
    run() {
      const due = [...tasks];
      tasks.clear();
      for (const task of due) task();
    },
  };
}

function fakeBinding(size = { width: 1000, height: 600 }) {
  const listeners = new Set<(t: Transform) => void>();
  const move = (t: Transform) => listeners.forEach((listener) => listener(t));
  return {
    size: () => size,
    apply: vi.fn(move),
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    destroy: vi.fn(),
    userMoves: move,
  } satisfies ViewportBinding & { userMoves: typeof move };
}

const element = () => ({}) as HTMLElement;

function setup(options: Partial<OrgChartOptions> = {}, overrides: Partial<ControllerDependencies> = {}) {
  const scheduler = manualScheduler();
  const engine = createFlextreeLayoutEngine();
  const layout = vi.fn(engine.layout);
  const bindings: ReturnType<typeof fakeBinding>[] = [];
  const chart = createOrgChartController(
    { data: sampleRows, fields: demoFields, ...options },
    {
      layoutEngine: { layout },
      // The fake element has no cards to focus.
      nodeFocus: undefined,
      scheduler: scheduler.schedule,
      createBinding: () => {
        bindings.push(fakeBinding());
        return bindings[bindings.length - 1];
      },
      ...overrides,
    },
  );
  const node = (id: string) => chart.getSnapshot().nodes.find((candidate) => candidate.id === id);
  const ids = () => chart.getSnapshot().nodes.map(({ id }) => id);
  return { chart, scheduler, layout, bindings, node, ids };
}

const small = [{ id: 'a' }, { id: 'b', parentId: 'a' }, { id: 'c', parentId: 'b' }];

describe('snapshot', () => {
  it('holds display data, state and tree position', () => {
    const { chart, node } = setup();
    expect(chart.getSnapshot().nodes).toHaveLength(12);
    expect(node('E1')).toMatchObject({
      name: 'Avery Stone', title: 'Chief Executive', department: 'Leadership', photo: '', initials: 'AS',
      type: 'person', teamCount: 2, expandable: true, expanded: true, selected: false, loading: false, match: false,
      level: 1, posInSet: 1, setSize: 2, width: 200, height: 84,
    });
    expect(node('E7')).toMatchObject({ initials: '?', type: 'vacant', level: 3, posInSet: 3, setSize: 3, expandable: false });
    expect(chart.getSnapshot().connectors.filter(({ kind }) => kind === 'dashed')).toHaveLength(3);
  });

  it('keeps its identity, and that of unchanged parts', () => {
    const { chart, node, layout } = setup();
    const before = chart.getSnapshot();
    const [e3, e4] = [node('E3'), node('E4')];
    expect(chart.getSnapshot()).toBe(before);
    chart.select('E3');
    const after = chart.getSnapshot();
    expect(after).not.toBe(before);
    expect(after.selected?.id).toBe('E3');
    expect(after.connectors).toBe(before.connectors);
    expect(node('E3')).not.toBe(e3);
    expect(node('E4')).toBe(e4);
    expect(layout).toHaveBeenCalledTimes(1);
  });

  it('does not change for actions without effect', () => {
    const { chart } = setup({}, { createDataSource: undefined });
    const before = chart.getSnapshot();
    const listener = vi.fn();
    chart.subscribe(listener);
    chart.toggle('nobody');
    chart.nodeClick('nobody');
    chart.focusNode('nobody');
    chart.select(null);
    chart.expandAll();
    chart.setOptions({ data: sampleRows, fields: { ...demoFields }, loadChildren: async () => [] });
    expect(listener).not.toHaveBeenCalled();
    expect(chart.getSnapshot()).toBe(before);
  });
});

describe('expanding', () => {
  it.each([[1, ['a']], [2, ['a', 'b']], [undefined, ['a', 'b', 'c']], [0, ['a']]])(
    'shows initialDepth %s',
    (initialDepth, expected) => {
      expect(setup({ data: small, fields: undefined, initialDepth }).ids()).toEqual(expected);
    },
  );

  it('toggles and reports only real changes', () => {
    const { chart, ids } = setup({ data: small, fields: undefined });
    const changes = vi.fn();
    chart.on('expandChange', changes);
    chart.toggle('b');
    expect(ids()).toEqual(['a', 'b']);
    chart.toggle('c');
    chart.collapseAll();
    expect(ids()).toEqual(['a']);
    chart.focusNode('c');
    expect(ids()).toEqual(['a', 'b', 'c']);
    expect(changes.mock.calls.map(([event]) => event)).toEqual([
      { ids: ['b'], expanded: false },
      { ids: ['a'], expanded: false },
      { ids: ['b', 'a'], expanded: true },
    ]);
  });
});

describe('data and options', () => {
  it('keeps the UI state of known nodes when data is replaced', () => {
    const { chart, ids } = setup({ data: small, fields: undefined });
    chart.toggle('b');
    chart.select('b');
    chart.setData([...small, { id: 'd', parentId: 'a' }, { id: 'e', parentId: 'd' }]);
    expect(ids()).toEqual(['a', 'b', 'd', 'e']);
    expect(chart.getSnapshot().selected?.id).toBe('b');
    chart.setData([{ id: 'a' }]);
    expect(chart.getSnapshot().selected).toBeNull();
  });

  it('keeps the orientation the user chose until the option changes', () => {
    const { chart } = setup({ orientation: 'vertical' });
    chart.setOrientation('horizontal');
    chart.setOptions({ orientation: 'vertical', compact: true });
    expect(chart.getSnapshot().orientation).toBe('horizontal');
    chart.setOptions({ orientation: undefined });
    expect(chart.getSnapshot().orientation).toBe('vertical');
  });
});

describe('events', () => {
  it('selects and emits on a click', () => {
    const { chart, node } = setup();
    const clicks = vi.fn();
    const off = chart.on('nodeClick', clicks);
    chart.nodeClick('E3');
    expect(node('E3')?.selected).toBe(true);
    expect(clicks).toHaveBeenCalledWith({ id: 'E3', person: expect.objectContaining({ name: 'Mira Okafor' }) });
    off();
    chart.nodeClick('E4');
    expect(clicks).toHaveBeenCalledTimes(1);
  });

  it('delivers errors in the initial data once, to the first listener', () => {
    const { chart } = setup({ data: [{ id: 'a', parentId: 'x' }], fields: undefined });
    const [first, second] = [vi.fn(), vi.fn()];
    chart.on('dataError', first);
    chart.on('dataError', second);
    expect(first.mock.calls).toEqual([[{ type: 'orphan', ids: ['a'] }]]);
    expect(second).not.toHaveBeenCalled();
    chart.setData([{ id: 'b' }, { id: 'b' }]);
    expect(second.mock.calls).toEqual([[{ type: 'duplicate', ids: ['b'] }]]);
  });

  it('forgets undelivered errors of replaced data', () => {
    const { chart } = setup({ data: [{ id: 'a', parentId: 'x' }], fields: undefined });
    chart.setData(small);
    const listener = vi.fn();
    chart.on('dataError', listener);
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('keyboard focus', () => {
  it('keeps one tab stop, and returns the focus to the card when the details close', () => {
    const nodeFocus = { focus: vi.fn(), isFromKeyboard: () => false };
    const { chart, node, ids } = setup({ data: small, fields: undefined }, { nodeFocus });
    const tabStops = () => ids().filter((id) => node(id)?.tabbable);
    chart.attach(element());
    expect(tabStops()).toEqual(['a']);
    chart.nodeClick('c');
    expect(tabStops()).toEqual(['c']);
    chart.toggle('b');
    expect(tabStops()).toEqual(['b']);
    expect(chart.keyDown('Escape')).toBe(true);
    expect(nodeFocus.focus).toHaveBeenLastCalledWith(expect.anything(), 'b');
  });
});

describe('measuring', () => {
  it('lays out once per batch and settles', () => {
    const { chart, scheduler, layout } = setup({ data: generateRows(200) });
    // Like a wrapper: draws every change, and measures every card it has drawn.
    const measure = () => {
      for (const { id } of chart.getSnapshot().nodes) chart.reportSize(id, 200, id === 'G2' ? 240 : 84.2);
    };
    const render = vi.fn(measure);
    chart.subscribe(render);
    measure();
    expect(layout).toHaveBeenCalledTimes(1);
    expect(scheduler.tasks.size).toBe(1);

    scheduler.run();
    expect(layout).toHaveBeenCalledTimes(2);
    expect(render).toHaveBeenCalledTimes(1);

    scheduler.run();
    expect(scheduler.tasks.size).toBe(0);
    expect(layout).toHaveBeenCalledTimes(2);
    expect(render).toHaveBeenCalledTimes(1);
  });

  it('moves reports when inline details open and close', () => {
    const { chart, scheduler, node } = setup();
    const closed = node('E5')!.y;
    chart.reportSize('E3', 200, 100);
    chart.reportSize('E3', 200, 284);
    scheduler.run();
    expect(node('E5')!.y).toBe(closed + 200);
    chart.reportSize('E3', 200, 84);
    scheduler.run();
    expect(node('E5')!.y).toBe(closed);
  });

  it('ignores hidden and unknown cards', () => {
    const { chart, scheduler } = setup();
    const before = chart.getSnapshot();
    chart.reportSize('E3', 0, 0);
    chart.reportSize('E4', NaN, 90);
    chart.reportSize('nobody', 300, 300);
    scheduler.run();
    expect(chart.getSnapshot()).toBe(before);
  });
});

describe('viewport', () => {
  /** Screen position of a node's centre. */
  const centre = ({ chart, node }: ReturnType<typeof setup>, id: string) => {
    const { x, y, k } = chart.getSnapshot().transform;
    const card = node(id)!;
    return [(card.x + card.width / 2) * k + x, (card.y + card.height / 2) * k + y].map(Math.round);
  };

  it('fits on attach and again when cards are measured, until the user moves', () => {
    const { chart, scheduler, bindings } = setup({ data: small, fields: undefined });
    const listener = vi.fn();
    chart.subscribe(listener);
    chart.attach(element());
    const fitted = chart.getSnapshot().transform;
    expect(fitted).not.toEqual({ x: 0, y: 0, k: 1 });
    expect(listener).toHaveBeenCalled();

    chart.reportSize('a', 200, 500);
    scheduler.run();
    const refitted = chart.getSnapshot().transform;
    expect(refitted.k).toBeLessThan(fitted.k);

    bindings[0].userMoves({ x: 5, y: 6, k: 1 });
    chart.reportSize('a', 200, 84);
    scheduler.run();
    expect(chart.getSnapshot().transform).toEqual({ x: 5, y: 6, k: 1 });
  });

  it('keeps a focused node centred when the cards around it are measured', () => {
    const context = setup({ initialDepth: 1 });
    const { chart, scheduler } = context;
    chart.attach(element());
    chart.focusNode('E9');
    expect(centre(context, 'E9')).toEqual([500, 300]);
    chart.reportSize('E1', 200, 300);
    scheduler.run();
    expect(centre(context, 'E9')).toEqual([500, 300]);
  });

  it('does not lay out again when panning or zooming', () => {
    const { chart, layout, bindings } = setup();
    chart.attach(element());
    layout.mockClear();
    const { nodes } = chart.getSnapshot();
    bindings[0].userMoves({ x: 1, y: 2, k: 1 });
    chart.zoomIn();
    expect(chart.getSnapshot().transform.k).toBe(1.25);
    chart.zoomOut();
    expect(chart.getSnapshot().nodes).toBe(nodes);
    expect(layout).not.toHaveBeenCalled();
  });

  it('survives a StrictMode remount', () => {
    const { chart, scheduler, bindings } = setup();
    const target = element();
    const mount = () => {
      const listener = vi.fn();
      chart.subscribe(listener);
      chart.attach(target);
      chart.reportSize('E1', 200, 120);
      return listener;
    };
    const first = mount();
    bindings[0].userMoves({ x: 7, y: 8, k: 0.5 });
    chart.destroy();
    chart.destroy();
    expect(bindings[0].destroy).toHaveBeenCalledTimes(1);
    expect(scheduler.tasks.size).toBe(0);
    first.mockClear();

    const second = mount();
    expect(bindings).toHaveLength(2);
    expect(bindings[1].apply).toHaveBeenLastCalledWith({ x: 7, y: 8, k: 0.5 });
    scheduler.run();
    expect(chart.getSnapshot().nodes[0].height).toBe(120);
    expect(second).toHaveBeenCalled();
    expect(first).not.toHaveBeenCalled();
  });
});

describe('extension points', () => {
  it('asks the data source for missing children and shows what it adds', () => {
    let target!: DataTarget;
    const source = { loadChildren: vi.fn(), loadAll: vi.fn(), stopLoadAll: vi.fn(), cancel: vi.fn() };
    const { chart, node, ids } = setup(
      { data: lazyRows, loadChildren: async () => [] },
      { createDataSource: (given) => ((target = given), source) },
    );
    const changes = vi.fn();
    chart.on('expandChange', changes);
    expect(node('L3')).toMatchObject({ expandable: true, expanded: false, teamCount: 2 });
    chart.toggle('L3');
    expect(source.loadChildren).toHaveBeenCalledWith('L3');
    target.setLoadStatus('L3', 'loading');
    expect(node('L3')?.loading).toBe(true);
    expect(changes).not.toHaveBeenCalled();

    target.addChildren('L3', [{ emp_id: 'L5' }, { emp_id: 'L6' }], true);
    expect(ids()).toContain('L6');
    expect(node('L3')).toMatchObject({ loading: false, expanded: true });
    expect(changes).toHaveBeenCalledWith({ ids: ['L3'], expanded: true });

    source.cancel.mockClear();
    chart.setData([]);
    expect(source.cancel).toHaveBeenCalledTimes(1);
  });

  it('exports through the injected exporter', async () => {
    await expect(setup({}, { exporter: undefined }).chart.exportAs('png')).rejects.toThrow('exporter');
    const exporter = vi.fn(async () => {});
    const { chart } = setup({}, { exporter });
    await chart.exportAs('pdf');
    expect(exporter).toHaveBeenCalledWith({ format: 'pdf', getSnapshot: chart.getSnapshot, element: null });
  });
});

it('works with its standard parts without a DOM', async () => {
  const chart = createOrgChartController({ data: small });
  const changed = new Promise<void>((resolve) => chart.subscribe(resolve));
  chart.reportSize('a', 200, 184);
  await changed;
  expect(chart.getSnapshot().nodes.map(({ height }) => height)).toEqual([184, 84, 84]);
  chart.destroy();
});

describe('details, keys and export', () => {
  it('opens on a node click and closes on Escape', () => {
    const { chart } = setup();
    expect(chart.getSnapshot().details).toBeNull();
    chart.nodeClick('E3');
    expect(chart.getSnapshot().details).toMatchObject({ mode: 'panel', id: 'E3', heading: 'Mira Okafor', position: null });
    expect(chart.keyDown('Escape')).toBe(true);
    expect(chart.getSnapshot().details).toBeNull();
    expect(chart.keyDown('Escape')).toBe(false);
  });

  it('uses the native template only with custom details enabled', () => {
    const { chart } = setup();
    chart.setNativeTemplate(true);
    chart.nodeClick('E3');
    expect(chart.getSnapshot().details?.body.kind).toBe('fields');
    chart.setOptions({ enableCustomDetails: true });
    expect(chart.getSnapshot().details?.body.kind).toBe('native');
  });

  it('keeps the snapshot when equal detail fields arrive in a new array', () => {
    const { chart } = setup({ detailFields: [{ key: 'email', label: 'Email' }] });
    const before = chart.getSnapshot();
    chart.setOptions({ detailFields: [{ key: 'email', label: 'Email' }] });
    expect(chart.getSnapshot()).toBe(before);
  });

  it('places a popover beside the card, and hides it with the card', () => {
    const { chart, node } = setup({ detailMode: 'popover' });
    chart.attach(element());
    chart.nodeClick('E3');
    const { position } = chart.getSnapshot().details!;
    const { x, k } = chart.getSnapshot().transform;
    const card = node('E3')!;
    expect(position!.left).toBeCloseTo(x + (card.x + card.width) * k + 12);
    chart.toggle('E1');
    expect(chart.getSnapshot().details).toBeNull();
    expect(chart.getSnapshot().selected?.id).toBe('E3');
  });

  it('turns the chart and reports a failed export', async () => {
    const { chart } = setup();
    chart.toggleOrientation();
    expect(chart.getSnapshot().orientation).toBe('horizontal');
    chart.requestExport();
    await vi.waitFor(() => expect(chart.getSnapshot().exportStatus).toBe('failed'));
  });

  it('handles the search keys', () => {
    const { chart } = setup();
    expect(chart.searchKeyDown('Escape')).toBe(false);
    chart.setQuery('mira');
    expect(chart.getSnapshot().searchStatus).toBe('busy');
    expect(chart.searchKeyDown('Escape')).toBe(true);
    expect(chart.getSnapshot().searchStatus).toBe('closed');
    expect(chart.searchKeyDown('Escape')).toBe(true);
    expect(chart.getSnapshot().search.query).toBe('');
    expect(chart.searchKeyDown('a')).toBe(false);
  });
});

describe('broken photos', () => {
  const url = 'https://photos.invalid/a.png';
  const data = [{ id: 'a', name: 'Ada Byron', photo: url }];

  it('gives initials on the node and in the details, until new data arrives', () => {
    const { chart, node } = setup({ data, fields: {} });
    chart.select('a');
    expect(node('a')?.photo).toBe(url);
    chart.reportPhotoError(url);
    expect(node('a')).toMatchObject({ photo: '', initials: 'AB' });
    expect(chart.getSnapshot().details).toMatchObject({ photo: '', initials: 'AB' });
    chart.setData([...data]);
    expect(node('a')?.photo).toBe(url);
    expect(chart.getSnapshot().details?.photo).toBe(url);
  });

  it('changes nothing when a report is repeated or empty', () => {
    const { chart } = setup({ data, fields: {} });
    const listener = vi.fn();
    chart.subscribe(listener);
    chart.reportPhotoError('');
    expect(listener).not.toHaveBeenCalled();
    chart.reportPhotoError(url);
    const after = chart.getSnapshot();
    chart.reportPhotoError(url);
    expect(chart.getSnapshot()).toBe(after);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
