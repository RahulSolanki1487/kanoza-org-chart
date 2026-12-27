import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import { demoFields, sampleRows } from '../../../../shared';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-search',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Search"
      todo="Type 'lena', then 'engineer', then 'zzz' in the search box. Use the arrow keys, Enter, Escape or a click."
      expected="Matches by name, title and department. Choosing one opens the branches above it, centres and highlights the card. 'zzz' says 'No matches'."
    >
      <div class="chart">
        <!-- Without searchNodes, the chart searches the rows it has. -->
        <kanoza-orgchart
          [data]="rows"
          [fields]="fields"
          [initialDepth]="2"
          (nodeClick)="log.nodeClick($event)"
          (expandChange)="log.expandChange($event)"
          (dataError)="log.dataError($event)"
        />
      </div>
    </sample-scenario-page>
  `,
})
export class SearchComponent {
  readonly log = inject(EventLog);
  readonly rows = sampleRows;
  readonly fields = demoFields;
}
