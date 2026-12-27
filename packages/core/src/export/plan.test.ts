import { describe, expect, it } from 'vitest';
import { EXPORT_PADDING, planExport } from './plan';

describe('planExport', () => {
  it('covers bounds with negative coordinates, at double size', () => {
    expect(planExport({ x: -300, y: -10, width: 500, height: 200 })).toEqual({
      x: -300 - EXPORT_PADDING,
      y: -10 - EXPORT_PADDING,
      width: 500 + 2 * EXPORT_PADDING,
      height: 200 + 2 * EXPORT_PADDING,
      scale: 2,
    });
  });

  it.each([
    [40_000, 900],
    [900, 40_000],
    [12_000, 9_000],
  ])('scales a %i by %i chart down to the canvas limits', (width, height) => {
    const plan = planExport({ x: 0, y: 0, width, height });
    expect(plan.scale).toBeLessThan(1);
    expect(Math.max(plan.width, plan.height) * plan.scale).toBeLessThanOrEqual(16_384 + 1e-6);
    expect(plan.width * plan.height * plan.scale ** 2).toBeLessThanOrEqual(16_777_216 + 1);
  });
});
