import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import { demoFields, sampleRows } from '../../../../shared';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-basics',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Basics"
      todo="Press the + and − pills, drag the canvas, use the mouse wheel or the + and − zoom buttons, press Fit. Change initialDepth."
      expected="Two roots (Avery Stone, Nadia Petrov). Branches open and close and are logged. Fit shows the whole chart. initialDepth 1 shows the roots only."
    >
      <div class="controls">
        <label>
          initialDepth
          <select (change)="setDepth($event)">
            <option value="">all levels</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
          </select>
        </label>
      </div>
      <div class="chart">
        <!-- initialDepth applies when the chart is created, so another value creates a new chart. -->
        @for (chart of [depth()]; track chart) {
          <kanoza-orgchart
            [data]="rows"
            [fields]="fields"
            [initialDepth]="chart"
            (nodeClick)="log.nodeClick($event)"
            (expandChange)="log.expandChange($event)"
            (dataError)="log.dataError($event)"
          />
        }
      </div>
    </sample-scenario-page>
  `,
})
export class BasicsComponent {
  readonly log = inject(EventLog);
  /** Keep the same array: a new one rebuilds the chart. */
  readonly rows = sampleRows;
  readonly fields = demoFields;
  readonly depth = signal<number | undefined>(undefined);

  setDepth(event: Event): void {
    this.depth.set(Number((event.target as HTMLSelectElement).value) || undefined);
  }
}
