/** Screen position = world position * k + (x, y). */
export interface Transform {
  x: number;
  y: number;
  k: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

/** A box in chart (world) coordinates; x and y are its top-left corner. */
export interface Rect extends Point, Size {}

export interface ScaleExtent {
  minScale: number;
  maxScale: number;
}

export const IDENTITY: Readonly<Transform> = Object.freeze({ x: 0, y: 0, k: 1 });

export function clampScale(k: number, { minScale, maxScale }: ScaleExtent): number {
  return Math.min(maxScale, Math.max(minScale, k));
}

/** The transform that puts the middle of `rect` in the middle of `size` at scale `k`. */
export function centerTransform(rect: Rect, size: Size, k: number): Transform {
  return {
    x: size.width / 2 - (rect.x + rect.width / 2) * k,
    y: size.height / 2 - (rect.y + rect.height / 2) * k,
    k,
  };
}

/**
 * Shows all of `bounds`, centred, with `padding` screen pixels around it. It never scales above
 * `maxScale`; it has no lower limit, so that a very large chart still fits.
 */
export function fitTransform(bounds: Rect, size: Size, padding: number, maxScale: number): Transform {
  // Padding gives way on containers too small to hold it.
  const pad = Math.min(padding, size.width / 4, size.height / 4);
  const k = Math.min(
    maxScale,
    bounds.width > 0 ? (size.width - 2 * pad) / bounds.width : maxScale,
    bounds.height > 0 ? (size.height - 2 * pad) / bounds.height : maxScale,
  );
  return centerTransform(bounds, size, k);
}

/** Changes the scale by `factor` while the chart point under `anchor` (screen) stays put. */
export function scaleAround(t: Transform, factor: number, anchor: Point, extent: ScaleExtent): Transform {
  // A chart fitted below minScale must not jump up to it when zooming.
  const k = clampScale(t.k * factor, { ...extent, minScale: Math.min(extent.minScale, t.k) });
  const ratio = k / t.k;
  return { x: anchor.x - (anchor.x - t.x) * ratio, y: anchor.y - (anchor.y - t.y) * ratio, k };
}

/** CSS for the content layer; the layer needs `transform-origin: 0 0`. */
export function toCssTransform({ x, y, k }: Transform): string {
  return `translate(${x}px, ${y}px) scale(${k})`;
}
