import type { ChartSnapshot } from '../store/snapshot';
import type { ExportPlan } from './plan';

export interface StageCopy {
  /** The element to draw: the whole chart at its layout size, without pan and zoom. */
  readonly page: HTMLElement;
  /** The colour behind the chart. */
  readonly background: string;
  /** Takes the copy out of the document. */
  remove(): void;
}

/** A photo as a data URL. Rejects when it cannot be read, such as from a server without CORS. */
export type ImageLoader = (url: string) => Promise<string>;

const CONNECTOR_STYLES = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray'];

/** Connectors are styled inline, so that they do not depend on the style sheet in the drawn image. */
function inlineConnectorStyles(svg: SVGSVGElement, view: Window): void {
  for (const path of Array.from(svg.querySelectorAll('path'))) {
    const style = view.getComputedStyle(path);
    for (const name of CONNECTOR_STYLES) path.style.setProperty(name, style.getPropertyValue(name));
  }
}

/** Gives the connector layer a real size, as some renderers clip a 1x1 SVG with visible overflow. */
function sizeConnectors(svg: SVGSVGElement, { x, y, width, height }: ExportPlan): void {
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.setAttribute('viewBox', `${x} ${y} ${width} ${height}`);
  svg.style.left = `${x}px`;
  svg.style.top = `${y}px`;
}

/** One photo that cannot be read must not fail the export: a card shows its initials instead. */
async function embedImages(page: HTMLElement, snapshot: ChartSnapshot, loadImage: ImageLoader): Promise<void> {
  const initials = new Map(snapshot.nodes.map((node) => [`kanoza-node-${node.id}`, node.initials]));
  await Promise.all(
    Array.from(page.querySelectorAll('img')).map(async (image) => {
      try {
        const data = await loadImage(image.currentSrc || image.src);
        image.removeAttribute('srcset');
        image.src = data;
        await image.decode();
      } catch {
        const card = image.closest('[data-testid^="kanoza-node-"]');
        const isAvatar = image.parentElement?.classList.contains('kanoza-avatar');
        image.replaceWith((isAvatar && initials.get(card?.getAttribute('data-testid') ?? '')) || '');
      }
    }),
  );
}

/**
 * Copies the stage of the chart around `viewport` to a hidden place inside the chart, where the same
 * theme applies. The live chart is not changed.
 */
export async function copyStage(
  viewport: HTMLElement,
  snapshot: ChartSnapshot,
  plan: ExportPlan,
  loadImage: ImageLoader,
): Promise<StageCopy> {
  const document = viewport.ownerDocument;
  const view = document.defaultView!;
  const stage = viewport.querySelector<HTMLElement>('.kanoza-stage');
  const chart = viewport.closest<HTMLElement>('.kanoza-orgchart');
  if (!stage || !chart) throw new Error('The chart is not drawn, so it cannot be exported.');

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;visibility:visible';
  const page = document.createElement('div');
  page.style.cssText = `position:relative;overflow:hidden;width:${plan.width}px;height:${plan.height}px`;
  const copy = stage.cloneNode(true) as HTMLElement;
  copy.style.transform = `translate(${-plan.x}px, ${-plan.y}px)`;
  page.append(copy);
  host.append(page);
  chart.append(host);

  try {
    const svg = copy.querySelector<SVGSVGElement>('.kanoza-connectors');
    if (svg) {
      sizeConnectors(svg, plan);
      inlineConnectorStyles(svg, view);
    }
    // A button makes no sense in a picture. Hidden, not removed, so that the card keeps its size.
    for (const button of Array.from(page.querySelectorAll<HTMLElement>('.kanoza-details-close'))) {
      button.style.visibility = 'hidden';
    }
    await embedImages(page, snapshot, loadImage);
    // The copy must not answer queries for the live chart.
    for (const element of Array.from(page.querySelectorAll('[data-testid], [id]'))) {
      element.removeAttribute('data-testid');
      element.removeAttribute('id');
    }
  } catch (error) {
    host.remove();
    throw error;
  }
  return { page, background: view.getComputedStyle(chart).backgroundColor, remove: () => host.remove() };
}
