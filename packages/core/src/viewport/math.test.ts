import { describe, expect, it } from 'vitest';
import { centerTransform, fitTransform, scaleAround, toCssTransform } from './math';

const size = { width: 1000, height: 600 };
const extent = { minScale: 0.1, maxScale: 2 };

describe('viewport math', () => {
  it('centres a rect at the given scale', () => {
    expect(centerTransform({ x: 100, y: 50, width: 200, height: 100 }, size, 2)).toEqual({ x: 100, y: 100, k: 2 });
  });

  it('fits wide bounds inside the padding and centres them', () => {
    const t = fitTransform({ x: -1000, y: 0, width: 2000, height: 400 }, size, 50, 1);
    expect(t).toEqual({ x: 500, y: 210, k: 0.45 });
  });

  it('is limited by height for tall bounds', () => {
    expect(fitTransform({ x: 0, y: 0, width: 100, height: 1000 }, size, 50, 1).k).toBe(0.5);
  });

  it('does not enlarge past maxScale but goes as low as needed', () => {
    expect(fitTransform({ x: 0, y: 0, width: 100, height: 100 }, size, 50, 1).k).toBe(1);
    expect(fitTransform({ x: 0, y: 0, width: 90_000, height: 100 }, size, 50, 1).k).toBeCloseTo(0.01);
  });

  it('keeps a positive scale in a container smaller than the padding', () => {
    const t = fitTransform({ x: 0, y: 0, width: 200, height: 84 }, { width: 40, height: 40 }, 32, 1);
    expect(t.k).toBeCloseTo(0.1);
  });

  it('handles a zero width', () => {
    expect(fitTransform({ x: 0, y: 0, width: 0, height: 1000 }, size, 50, 1).k).toBe(0.5);
  });

  it('keeps the anchor point still while scaling, within the limits', () => {
    const anchor = { x: 500, y: 300 };
    expect(scaleAround({ x: 0, y: 0, k: 1 }, 2, anchor, extent)).toEqual({ x: -500, y: -300, k: 2 });
    expect(scaleAround({ x: 0, y: 0, k: 1 }, 10, anchor, extent).k).toBe(2);
    expect(scaleAround({ x: 0, y: 0, k: 0.02 }, 0.5, anchor, extent).k).toBe(0.02);
    expect(scaleAround({ x: 0, y: 0, k: 0.02 }, 2, anchor, extent).k).toBeCloseTo(0.04);
  });

  it('formats CSS', () => {
    expect(toCssTransform({ x: 1, y: -2, k: 0.5 })).toBe('translate(1px, -2px) scale(0.5)');
  });
});
