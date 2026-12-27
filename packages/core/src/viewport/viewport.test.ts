import { describe, expect, it, vi } from 'vitest';
import type { Size, Transform } from './math';
import { Viewport } from './viewport';
import type { ViewportBinding } from './viewport';

function fakeBinding(size: Size = { width: 1000, height: 600 }) {
  const listeners = new Set<(t: Transform) => void>();
  return {
    size: () => size,
    apply: vi.fn((t: Transform) => listeners.forEach((l) => l(t))),
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    destroy: vi.fn(),
    userMoves: (t: Transform) => listeners.forEach((l) => l(t)),
  } satisfies ViewportBinding & { userMoves(t: Transform): void };
}

const card = { x: 400, y: 200, width: 200, height: 84 };

describe('Viewport', () => {
  it('fits the chart and publishes the transform', () => {
    const viewport = new Viewport(fakeBinding(), { padding: 0 });
    const listener = vi.fn();
    viewport.subscribe(listener);
    viewport.fit({ x: 0, y: 0, width: 2000, height: 600 });
    expect(viewport.getTransform()).toEqual({ x: 0, y: 150, k: 0.5 });
    expect(listener).toHaveBeenCalledWith({ x: 0, y: 150, k: 0.5 });
  });

  it('focuses at natural size when zoomed out, and keeps a closer zoom', () => {
    const binding = fakeBinding();
    const viewport = new Viewport(binding);
    binding.userMoves({ x: 0, y: 0, k: 0.3 });
    viewport.focus(card);
    expect(viewport.getTransform()).toEqual({ x: 0, y: 58, k: 1 });
    binding.userMoves({ x: 0, y: 0, k: 1.5 });
    viewport.focus(card);
    expect(viewport.getTransform().k).toBe(1.5);
  });

  it('zooms about the centre', () => {
    const viewport = new Viewport(fakeBinding(), { zoomStep: 2 });
    viewport.zoomIn();
    expect(viewport.getTransform()).toEqual({ x: -500, y: -300, k: 2 });
    viewport.zoomOut();
    expect(viewport.getTransform()).toEqual({ x: 0, y: 0, k: 1 });
  });

  it('does nothing for a hidden container or an empty chart', () => {
    const hidden = fakeBinding({ width: 0, height: 0 });
    const viewport = new Viewport(hidden);
    viewport.fit(card);
    viewport.focus(card);
    viewport.zoomIn();
    expect(hidden.apply).not.toHaveBeenCalled();

    const shown = fakeBinding();
    new Viewport(shown).fit({ x: 0, y: 0, width: 0, height: 0 });
    expect(shown.apply).not.toHaveBeenCalled();
  });

  it('stops listening and destroys the binding', () => {
    const binding = fakeBinding();
    const viewport = new Viewport(binding);
    const listener = vi.fn();
    viewport.subscribe(listener);
    viewport.destroy();
    binding.userMoves({ x: 1, y: 1, k: 1 });
    expect(listener).not.toHaveBeenCalled();
    expect(binding.destroy).toHaveBeenCalled();
  });
});

describe('reveal', () => {
  it('pans just enough to show a box above the covered part, without zooming', () => {
    const binding = fakeBinding({ width: 400, height: 600 });
    const viewport = new Viewport(binding);
    viewport.reveal({ x: 500, y: 450, width: 200, height: 84 }, 350);
    expect(viewport.getTransform()).toEqual({ x: -316, y: -300, k: 1 });
    const moved = viewport.getTransform();
    viewport.reveal({ x: 500, y: 450, width: 200, height: 84 }, 350);
    expect(viewport.getTransform()).toBe(moved);
  });
});
