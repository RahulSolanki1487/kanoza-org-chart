import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-bad-data',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Bad data"
      todo="Open this page and read the event log."
      expected="Three dataError lines: duplicate (2), orphan (4) and cycle (5, 6). The chart still draws: the first row of a duplicate wins, the orphan and one member of the cycle become roots."
    >
      <div class="chart">
        <kanoza-orgchart
          [data]="rows"
          (nodeClick)="log.nodeClick($event)"
          (expandChange)="log.expandChange($event)"
          (dataError)="log.dataError($event)"
        />
      </div>
    </sample-scenario-page>
  `,
})
export class BadDataComponent {
  readonly log = inject(EventLog);

  readonly rows = [
    { id: '1', parentId: null, name: 'Good Root' },
    { id: '2', parentId: '1', name: 'First Copy' },
    { id: '2', parentId: '1', name: 'Second Copy' },
    { id: '3', parentId: '1', name: 'Good Report' },
    { id: '4', parentId: '99', name: 'Orphan (manager 99 is missing)' },
    { id: '5', parentId: '6', name: 'Cycle A' },
    { id: '6', parentId: '5', name: 'Cycle B' },
  ];
}
