import type { ExportFormat } from '../store/ports';

/** The choices of the export control, in order. */
export const EXPORT_FORMATS: readonly { readonly value: ExportFormat; readonly label: string }[] = [
  { value: 'png', label: 'PNG' },
  { value: 'pdf', label: 'PDF' },
];
