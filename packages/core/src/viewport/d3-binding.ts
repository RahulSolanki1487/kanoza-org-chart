import { select } from 'd3-selection';
import { zoom, zoomIdentity } from 'd3-zoom';
import type { ScaleExtent, Transform } from './math';
import { VIEWPORT_DEFAULTS } from './viewport';
import type { ViewportBinding } from './viewport';

/**
 * Binds wheel and pinch zoom and drag pan to `element`, the fixed-size area around the chart.
 * Call it in the browser only, and pass the same scale limits as to `Viewport`.
 */
export function createD3ZoomBinding(element: HTMLElement, options: Partial<ScaleExtent> = {}): ViewportBinding {
  const { minScale, maxScale } = { ...VIEWPORT_DEFAULTS, ...options };
  const listeners = new Set<(transform: Transform) => void>();
  const size = () => ({ width: element.clientWidth, height: element.clientHeight });
  const behavior = zoom<HTMLElement, unknown>()
    .extent(() => [
      [0, 0],
      [element.clientWidth, element.clientHeight],
    ])
    .scaleExtent([minScale, maxScale])
    // A press that moves a few pixels is still a click on a card.
    .clickDistance(4)
    .on('zoom', ({ transform: { x, y, k } }) => {
      for (const listener of listeners) listener({ x, y, k });
    });
  let observer: ResizeObserver | undefined;
  const selection = select<HTMLElement, unknown>(element);
  const previousTouchAction = element.style.touchAction;
  element.style.touchAction = 'none';
  selection.call(behavior).on('dblclick.zoom', null);

  return {
    size,
    apply({ x, y, k }) {
      // A fitted chart may sit below minScale; widen the limit so the user's next gesture does not jump.
      behavior.scaleExtent([Math.min(minScale, k), maxScale]);
      selection.call(behavior.transform, zoomIdentity.translate(x, y).scale(k));
    },
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onResize(listener) {
      if (typeof ResizeObserver === 'undefined') return () => {};
      observer?.disconnect();
      observer = new ResizeObserver(() => listener());
      observer.observe(element);
      return () => observer?.disconnect();
    },
    destroy() {
      observer?.disconnect();
      selection.on('.zoom', null);
      behavior.on('zoom', null);
      element.style.touchAction = previousTouchAction;
      listeners.clear();
    },
  };
}
