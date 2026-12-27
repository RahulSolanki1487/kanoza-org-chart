import type { OrgChartOptions } from '../types';
import { createTemplateValues, getDetailFields } from './detail-fields';
import type { DetailContext, DetailField, DetailFieldOptions } from './detail-fields';
import { renderDetailTemplate } from './template';

/** What a wrapper draws inside the details view. */
export type DetailBody =
  /** Render the framework's own template with the person. */
  | { readonly kind: 'native' }
  /** Insert as HTML. The values in it are escaped; the markup is the developer's. */
  | { readonly kind: 'template'; readonly html: string }
  | { readonly kind: 'fields'; readonly fields: readonly DetailField[] };

export type DetailBodyOptions = DetailFieldOptions & Pick<OrgChartOptions, 'enableCustomDetails' | 'detailTemplate'>;

/**
 * Decides what the details of a person show: a native template, else `detailTemplate`, else the
 * field list. Unless `enableCustomDetails` is exactly `true` it is always the field list.
 */
export function resolveDetailBody(
  context: DetailContext,
  options: DetailBodyOptions,
  hasNativeTemplate: boolean,
): DetailBody {
  if (options.enableCustomDetails === true) {
    if (hasNativeTemplate) return { kind: 'native' };
    const { detailTemplate } = options;
    if (typeof detailTemplate === 'string' && detailTemplate.trim() !== '') {
      return { kind: 'template', html: renderDetailTemplate(detailTemplate, createTemplateValues(context, options)) };
    }
  }
  return { kind: 'fields', fields: getDetailFields(context, options) };
}
