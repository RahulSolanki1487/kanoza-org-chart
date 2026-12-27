import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CORE_PACKAGE } from 'kanoza-orgchart-core';

@Component({
  selector: 'kanoza-org-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<div class="kanoza-orgchart" [attr.data-core]="corePackage"></div>',
})
export class OrgChartComponent {
  readonly corePackage = CORE_PACKAGE;
}
