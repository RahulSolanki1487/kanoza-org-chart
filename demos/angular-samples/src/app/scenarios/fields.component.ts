import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import type { FieldMap } from 'kanoza-orgchart-angular';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-fields',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Own field names"
      todo="Click a card. The rows use staffNo, boss, label, role and team, mapped with [fields]."
      expected="Cards show the names, roles and teams; the details show the manager's name."
    >
      <div class="chart">
        <kanoza-orgchart
          [data]="rows"
          [fields]="fields"
          (nodeClick)="log.nodeClick($event)"
          (expandChange)="log.expandChange($event)"
          (dataError)="log.dataError($event)"
        />
      </div>
    </sample-scenario-page>
  `,
})
export class FieldsComponent {
  readonly log = inject(EventLog);

  readonly rows = [
    { staffNo: 100, boss: null, label: 'Sol Ferris', role: 'Head of Studio', team: 'Studio' },
    { staffNo: 101, boss: 100, label: 'Mo Keane', role: 'Editor', team: 'Words' },
    { staffNo: 102, boss: 100, label: 'Ada Quist', role: 'Illustrator', team: 'Pictures' },
  ];

  /** Chart field to the name of your property. */
  readonly fields: FieldMap = { id: 'staffNo', parentId: 'boss', name: 'label', title: 'role', department: 'team' };
}
