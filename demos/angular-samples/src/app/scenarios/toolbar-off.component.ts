import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import { demoFields, sampleRows } from '../../../../shared';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-toolbar-off',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Toolbar off"
      todo="Look above the chart, then expand, collapse, zoom and click cards."
      expected="No search box or toolbar buttons. The zoom buttons and everything on the chart still work."
    >
      <div class="chart">
        <kanoza-orgchart
          [data]="rows"
          [fields]="fields"
          [toolbar]="false"
          (nodeClick)="log.nodeClick($event)"
          (expandChange)="log.expandChange($event)"
          (dataError)="log.dataError($event)"
        />
      </div>
    </sample-scenario-page>
  `,
})
export class ToolbarOffComponent {
  readonly log = inject(EventLog);
  readonly rows = sampleRows;
  readonly fields = demoFields;
}
