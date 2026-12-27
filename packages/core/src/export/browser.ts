// The parts of an export that need a browser. Nothing here runs when the module is imported.
import type { ImageLoader, StageCopy } from './stage-copy';
import type { ExportPlan } from './plan';

const IMAGE_TIMEOUT = 5000;

export const fetchImage: ImageLoader = async (url) => {
  if (url.startsWith('data:')) return url;
  const response = await fetch(url, { signal: AbortSignal.timeout(IMAGE_TIMEOUT) });
  if (!response.ok) throw new Error(`Image ${response.status}`);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
};

/** Draws a copy of the stage to a PNG data URL. `html-to-image` is loaded on the first export only. */
export async function renderPng({ page, background }: StageCopy, { width, height, scale }: ExportPlan): Promise<string> {
  const { toPng } = await import('html-to-image');
  const png = await toPng(page, {
    width,
    height,
    pixelRatio: scale,
    backgroundColor: background,
    // The size is within the limits already.
    skipAutoScale: true,
  });
  // A canvas that the browser refuses gives an empty URL.
  if (png.length < 100) throw new Error('The chart is too large to export.');
  return png;
}

export function saveFile(file: Blob, name: string): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Some browsers read the URL after the click has returned.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Resolves when the wrapper has drawn the latest changes. */
export const nextPaint = (): Promise<void> =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
