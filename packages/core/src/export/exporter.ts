import type { ChartExporter } from '../store/ports';
import { fetchImage, nextPaint, renderPng, saveFile } from './browser';
import { createEncoders } from './encoders';
import { planExport } from './plan';
import { copyStage } from './stage-copy';

export interface ExporterParts {
  readonly settle: typeof nextPaint;
  readonly copy: typeof copyStage;
  readonly loadImage: typeof fetchImage;
  readonly render: typeof renderPng;
  readonly encoders: ReturnType<typeof createEncoders>;
  readonly save: typeof saveFile;
}

/**
 * Saves a picture of the whole chart as it is expanded now, whatever the pan and zoom. Nodes that are
 * collapsed or not loaded are not in it. Safe to create on a server.
 */
export function createChartExporter(parts: Partial<ExporterParts> = {}): ChartExporter {
  const {
    settle = nextPaint,
    copy = copyStage,
    loadImage = fetchImage,
    render = renderPng,
    encoders = createEncoders(),
    save = saveFile,
  } = parts;

  return async ({ format, getSnapshot, element }) => {
    if (!element) throw new Error('The chart is not attached, so it cannot be exported.');
    await settle();
    const snapshot = getSnapshot();
    const plan = planExport(snapshot.bounds);
    const stage = await copy(element, snapshot, plan, loadImage);
    let png: string;
    try {
      png = await render(stage, plan);
    } finally {
      stage.remove();
    }
    save(await encoders[format](png, plan), `org-chart.${format}`);
  };
}
