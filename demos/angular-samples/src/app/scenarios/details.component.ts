import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import type { DetailMode, FieldDef } from 'kanoza-orgchart-angular';
import { demoFields, sampleRows } from '../../../../shared';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-details',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Details: panel, popover, inline"
      todo="Click a card, then try each detailMode and tick custom detailFields. Close with × or Escape."
      expected="Panel at the side (a bottom sheet on a phone), popover beside the card, or inside the card. Custom fields show Role, Reports to, Email (a link), Joined and Staff code."
    >
      <div class="controls">
        <label>
          detailMode
          <select (change)="setMode($event)">
            <option value="panel">panel</option>
            <option value="popover">popover</option>
            <option value="inline">inline</option>
          </select>
        </label>
        <label><input type="checkbox" (change)="custom.set(!custom())" /> custom detailFields</label>
      </div>
      <div class="chart">
        <kanoza-orgchart
          [data]="rows"
          [fields]="fields"
          [detailMode]="mode()"
          [detailFields]="custom() ? detailFields : undefined"
          (nodeClick)="log.nodeClick($event)"
          (expandChange)="log.expandChange($event)"
          (dataError)="log.dataError($event)"
        />
      </div>
    </sample-scenario-page>
  `,
})
export class DetailsComponent {
  readonly log = inject(EventLog);
  readonly rows = sampleRows;
  readonly fields = demoFields;
  readonly mode = signal<DetailMode>('panel');
  readonly custom = signal(false);

  /** A key is a chart field (`title`, `manager`) or a property of your row (`employee_code`). */
  readonly detailFields: readonly FieldDef[] = [
    { key: 'title', label: 'Role' },
    { key: 'manager', label: 'Reports to' },
    { key: 'email', label: 'Email', type: 'email' },
    { key: 'joiningDate', label: 'Joined', type: 'date' },
    { key: 'employee_code', label: 'Staff code' },
  ];

  setMode(event: Event): void {
    this.mode.set((event.target as HTMLSelectElement).value as DetailMode);
  }
}
