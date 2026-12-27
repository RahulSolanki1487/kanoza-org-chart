import { IDENTITY, centerTransform, clampScale, fitTransform, scaleAround } from './math';
import type { Rect, ScaleExtent, Size, Transform } from './math';

/** The viewport's only contact with the DOM. */
export interface ViewportBinding {
  /** Current size of the visible area in screen pixels. */
  size(): Size;
  /** Moves to `transform` and notifies `onChange` listeners before returning. */
  apply(transform: Transform): void;
  /** Reports every move, by the user or by `apply`. Returns an unsubscribe function. */
  onChange(listener: (transform: Transform) => void): () => void;
  destroy(): void;
}

export interface ViewportOptions extends Partial<ScaleExtent> {
  /** Screen pixels left free around the chart by `fit`. */
  padding?: number;
  /** Factor for one `zoomIn` or `zoomOut` step. */
  zoomStep?: number;
}

export const VIEWPORT_DEFAULTS: Readonly<Required<ViewportOptions>> = Object.freeze({
  minScale: 0.1,
  maxScale: 2,
  padding: 32,
  zoomStep: 1.25,
});

export class Viewport {
  private transform: Transform = { ...IDENTITY };
  private readonly listeners = new Set<(transform: Transform) => void>();
  private readonly options: Required<ViewportOptions>;
  private readonly unbind: () => void;

  constructor(
    private readonly binding: ViewportBinding,
    options: ViewportOptions = {},
  ) {
    this.options = { ...VIEWPORT_DEFAULTS, ...options };
    this.unbind = binding.onChange((transform) => {
      this.transform = transform;
      for (const listener of this.listeners) listener(transform);
    });
  }

  getTransform = (): Transform => this.transform;

  subscribe = (listener: (transform: Transform) => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Shows the whole chart. Does nothing while the container is hidden or the chart is empty. */
  fit(bounds: Rect): void {
    const size = this.visibleSize();
    if (!size || (bounds.width <= 0 && bounds.height <= 0)) return;
    // Small charts are not blown up past their natural size.
    const maxScale = Math.min(1, this.options.maxScale);
    this.binding.apply(fitTransform(bounds, size, this.options.padding, maxScale));
  }

  /** Centres `rect`, zooming in to natural size if the chart is currently smaller. */
  focus(rect: Rect): void {
    const size = this.visibleSize();
    if (!size) return;
    const k = clampScale(Math.max(this.transform.k, 1), this.options);
    this.binding.apply(centerTransform(rect, size, k));
  }

  zoomIn(): void {
    this.zoomBy(this.options.zoomStep);
  }

  zoomOut(): void {
    this.zoomBy(1 / this.options.zoomStep);
  }

  destroy(): void {
    this.unbind();
    this.listeners.clear();
    this.binding.destroy();
  }

  private zoomBy(factor: number): void {
    const size = this.visibleSize();
    if (!size) return;
    const anchor = { x: size.width / 2, y: size.height / 2 };
    this.binding.apply(scaleAround(this.transform, factor, anchor, this.options));
  }

  private visibleSize(): Size | undefined {
    const size = this.binding.size();
    return size.width > 0 && size.height > 0 ? size : undefined;
  }
}
