import { describe, expect, it, vi } from 'vitest';
import { createD3ZoomBinding } from './d3-binding';

/** Just enough of an element for d3 to attach to and to move programmatically. */
function fakeElement() {
  return {
    clientWidth: 1000,
    clientHeight: 600,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    style: { touchAction: 'auto', setProperty: vi.fn(), removeProperty: vi.fn() },
  };
}

describe('createD3ZoomBinding', () => {
  it('reads the size, reports applied transforms and cleans up', () => {
    const element = fakeElement();
    const binding = createD3ZoomBinding(element as unknown as HTMLElement);
    const listener = vi.fn();
    binding.onChange(listener);
    expect(element.style.touchAction).toBe('none');
    expect(binding.size()).toEqual({ width: 1000, height: 600 });

    // Below the minimum scale, as a fit of a very large chart would be.
    binding.apply({ x: 10, y: 20, k: 0.01 });
    expect(listener).toHaveBeenLastCalledWith({ x: 10, y: 20, k: 0.01 });

    binding.destroy();
    expect(element.style.touchAction).toBe('auto');
    expect(element.removeEventListener).toHaveBeenCalled();
  });
});
