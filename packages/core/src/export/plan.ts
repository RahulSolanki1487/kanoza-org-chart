import type { Rect } from '../viewport';

/** Room around the chart, so that badges, toggles and shadows are not cut off. */
export const EXPORT_PADDING = 24;
/** Canvas limits that every current browser accepts, mobile Safari included. */
const MAX_SIDE = 16_384;
const MAX_AREA = 16_777_216;
/** Twice the layout size, for sharp text. */
const PREFERRED_SCALE = 2;

export interface ExportPlan {
  /** Top left corner of the picture in chart coordinates. */
  readonly x: number;
  readonly y: number;
  /** Size in layout pixels. */
  readonly width: number;
  readonly height: number;
  /** Image pixels per layout pixel; below 1 for a chart too large for a canvas. */
  readonly scale: number;
}

export function planExport(bounds: Readonly<Rect>): ExportPlan {
  const x = Math.floor(bounds.x - EXPORT_PADDING);
  const y = Math.floor(bounds.y - EXPORT_PADDING);
  const width = Math.ceil(bounds.x + bounds.width + EXPORT_PADDING) - x;
  const height = Math.ceil(bounds.y + bounds.height + EXPORT_PADDING) - y;
  const scale = Math.min(PREFERRED_SCALE, MAX_SIDE / width, MAX_SIDE / height, Math.sqrt(MAX_AREA / (width * height)));
  return { x, y, width, height, scale };
}
