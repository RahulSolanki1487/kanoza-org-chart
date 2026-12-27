import type { OrgChartController } from 'kanoza-orgchart-core';

/** What a template ref on the chart offers. */
export type KanozaOrgChartHandle = Pick<
  OrgChartController,
  'fit' | 'focusNode' | 'expandAll' | 'collapseAll' | 'exportAs'
>;
