import { OrgChartController } from './controller';
import type { ControllerDependencies } from './controller';
import { createFlextreeLayoutEngine } from './layout';
import { scheduleFrame } from './store';
import type { OrgChartOptions } from './types';
import { createD3ZoomBinding } from './viewport';

/** Creates a controller with the standard parts; `overrides` replaces any of them. Safe on a server. */
export function createOrgChartController(
  options: OrgChartOptions,
  overrides: Partial<ControllerDependencies> = {},
): OrgChartController {
  return new OrgChartController(options, {
    layoutEngine: createFlextreeLayoutEngine(),
    scheduler: scheduleFrame,
    createBinding: (element) => createD3ZoomBinding(element, overrides.viewport),
    ...overrides,
  });
}
