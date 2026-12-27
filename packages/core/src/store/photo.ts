/**
 * Calls `report` for an image that failed before its `error` listener was there, as after server rendering.
 * `decode` confirms it, because a good SVG without a size also has no natural width.
 */
export function reportBrokenImage(image: HTMLImageElement, report: () => void): void {
  if (image.complete && image.naturalWidth === 0) image.decode().catch(report);
}
