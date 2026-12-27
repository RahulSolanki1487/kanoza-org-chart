import { describe, expect, it, vi } from 'vitest';
import type { ChartSnapshot } from '../store/snapshot';
import { createChartExporter, type ExporterParts } from './exporter';

const snapshot = { bounds: { x: -100, y: 0, width: 300, height: 100 }, nodes: [] } as unknown as ChartSnapshot;
const request = { getSnapshot: () => snapshot, element: {} as HTMLElement };

function setup(overrides: Partial<ExporterParts> = {}) {
  const remove = vi.fn();
  const save = vi.fn();
  const exporter = createChartExporter({
    settle: async () => {},
    copy: async () => ({ page: {} as HTMLElement, background: '', remove }),
    render: async () => 'data:image/png;base64,iVBORw==',
    save,
    ...overrides,
  });
  return { exporter, remove, save };
}

describe('createChartExporter', () => {
  it('saves a PNG and removes the copy', async () => {
    const { exporter, remove, save } = setup();
    await exporter({ ...request, format: 'png' });
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ type: 'image/png', size: 4 }), 'org-chart.png');
    expect(remove).toHaveBeenCalledOnce();
  });

  it('removes the copy when drawing fails', async () => {
    const { exporter, remove, save } = setup({ render: () => Promise.reject(new Error('no canvas')) });
    await expect(exporter({ ...request, format: 'pdf' })).rejects.toThrow('no canvas');
    expect(remove).toHaveBeenCalledOnce();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects a chart that is not attached', async () => {
    await expect(setup().exporter({ ...request, element: null, format: 'png' })).rejects.toThrow('attached');
  });
});
