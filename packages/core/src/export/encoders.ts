import type { ExportFormat } from '../store/ports';
import type { ExportPlan } from './plan';

/** Turns a picture of the chart, a PNG data URL, into the file to save. */
export type Encoder = (png: string, plan: ExportPlan) => Promise<Blob>;

/** The largest page side that PDF readers accept, in points. */
const MAX_PAGE_SIDE = 14_400;
const POINTS_PER_PIXEL = 0.75;

const toPng: Encoder = async (png) => {
  const bytes = Uint8Array.from(atob(png.slice(png.indexOf(',') + 1)), (char) => char.charCodeAt(0));
  return new Blob([bytes], { type: 'image/png' });
};

/** One page of the size of the chart. */
const pdfEncoder =
  (load: () => Promise<typeof import('jspdf')>): Encoder =>
  async (png, { width, height }) => {
    const { jsPDF: Pdf } = await load();
    const points = Math.min(POINTS_PER_PIXEL, MAX_PAGE_SIDE / Math.max(width, height));
    const page = [width * points, height * points] as const;
    const pdf = new Pdf({
      unit: 'pt',
      format: [...page],
      orientation: width > height ? 'landscape' : 'portrait',
    });
    pdf.addImage(png, 'PNG', 0, 0, page[0], page[1], undefined, 'FAST');
    return pdf.output('blob');
  };

/** `jspdf` is loaded on the first PDF export only. */
export const createEncoders = (
  loadPdf: () => Promise<typeof import('jspdf')> = () => import('jspdf'),
): Readonly<Record<ExportFormat, Encoder>> => ({ png: toPng, pdf: pdfEncoder(loadPdf) });
