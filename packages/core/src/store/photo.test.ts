import { describe, expect, it, vi } from 'vitest';
import { reportBrokenImage } from './photo';

async function reportsFor(complete: boolean, naturalWidth: number, decodes: boolean): Promise<number> {
  const report = vi.fn();
  const decode = () => (decodes ? Promise.resolve() : Promise.reject(new Error('broken')));
  reportBrokenImage({ complete, naturalWidth, decode } as unknown as HTMLImageElement, report);
  await new Promise((resolve) => setTimeout(resolve));
  return report.mock.calls.length;
}

describe('reportBrokenImage', () => {
  it('reports an image that had already failed', async () => {
    expect(await reportsFor(true, 0, false)).toBe(1);
  });

  it('leaves loading images, loaded images and sizeless SVGs alone', async () => {
    expect(await reportsFor(false, 0, false)).toBe(0);
    expect(await reportsFor(true, 40, true)).toBe(0);
    expect(await reportsFor(true, 0, true)).toBe(0);
  });
});
