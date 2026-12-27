import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import type { Orientation } from 'kanoza-orgchart-angular';
import { demoFields, generateRows } from '../../../../shared';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-layouts',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Layouts"
      todo="Switch between vertical and horizontal, and tick compact. Press Fit after each change."
      expected="Horizontal grows left to right. Compact stacks teams without reports of their own, so the chart is narrower."
    >
      <div class="controls">
        <label>
          orientation
          <select (change)="setOrientation($event)">
            <option value="vertical">vertical</option>
            <option value="horizontal">horizontal</option>
          </select>
        </label>
        <label><input type="checkbox" (change)="compact.set(!compact())" /> compact</label>
        <span>The toolbar button also switches the orientation; the select above does not follow it.</span>
      </div>
      <div class="chart">
        <kanoza-orgchart
          [data]="rows"
          [fields]="fields"
          [orientation]="orientation()"
          [compact]="compact()"
          (nodeClick)="log.nodeClick($event)"
          (expandChange)="log.expandChange($event)"
          (dataError)="log.dataError($event)"
        />
      </div>
    </sample-scenario-page>
  `,
})
export class LayoutsComponent {
  readonly log = inject(EventLog);
  readonly rows = generateRows(30);
  readonly fields = demoFields;
  readonly orientation = signal<Orientation>('vertical');
  readonly compact = signal(false);

  setOrientation(event: Event): void {
    this.orientation.set((event.target as HTMLSelectElement).value as Orientation);
  }
}
