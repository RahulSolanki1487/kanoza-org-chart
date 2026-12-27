import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import type { OrgRow } from 'kanoza-orgchart-angular';
import { demoFields, sampleRows } from '../../../../shared';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

const NO_ROWS: readonly OrgRow[] = [];

@Component({
  selector: 'sample-empty',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Empty data"
      todo="Press Fit, Expand all and search while it is empty. Then load the rows and remove them again."
      expected="An empty canvas with a working toolbar and no errors. A new data array redraws the chart."
    >
      <div class="controls">
        <button type="button" (click)="rows.set(sample)">Load rows</button>
        <button type="button" (click)="rows.set(none)">Remove rows</button>
      </div>
      <div class="chart">
        <kanoza-orgchart
          [data]="rows()"
          [fields]="fields"
          (nodeClick)="log.nodeClick($event)"
          (expandChange)="log.expandChange($event)"
          (dataError)="log.dataError($event)"
        />
      </div>
    </sample-scenario-page>
  `,
})
export class EmptyComponent {
  readonly log = inject(EventLog);
  readonly fields = demoFields;
  readonly sample: readonly OrgRow[] = sampleRows;
  readonly none = NO_ROWS;
  readonly rows = signal(NO_ROWS);
}
