import type { Rect, Size, Transform } from '../viewport';

/** Where the popover goes, in pixels from the top left of the viewport element. */
export interface PopoverPosition {
  readonly left: number;
  readonly top: number;
  readonly maxHeight: number;
}

/** `width` is that of `.kanoza-popover` in the theme. */
export const POPOVER = { width: 280, maxHeight: 360, gap: 12, margin: 8 } as const;

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(value, max));

/** To the right of the node, or else to its left, and always inside the viewport. */
export function popoverPosition(node: Readonly<Rect>, { x, y, k }: Readonly<Transform>, view: Size): PopoverPosition {
  const { width, gap, margin } = POPOVER;
  const right = x + (node.x + node.width) * k + gap;
  const beside = right + width <= view.width - margin ? right : x + node.x * k - gap - width;
  const maxHeight = Math.max(0, Math.min(POPOVER.maxHeight, view.height - 2 * margin));
  return {
    left: clamp(beside, margin, view.width - width - margin),
    top: clamp(y + node.y * k, margin, view.height - maxHeight - margin),
    maxHeight,
  };
}
