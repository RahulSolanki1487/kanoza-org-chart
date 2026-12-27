import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import { demoFields, sampleRows } from '../../../../shared';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-dark-theme',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Dark theme"
      todo="Click a card, search for someone, then switch the theme off and on."
      expected="The chart, toolbar, search list and details follow data-bs-theme on the page, and stay readable."
    >
      <div class="controls">
        <label><input type="checkbox" checked (change)="dark.set(!dark())" /> data-bs-theme="dark"</label>
      </div>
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
export class DarkThemeComponent {
  readonly log = inject(EventLog);
  readonly rows = sampleRows;
  readonly fields = demoFields;
  readonly dark = signal(true);

  constructor() {
    // The chart follows data-bs-theme on any ancestor; here the whole page, until you leave it.
    const root = inject(DOCUMENT).documentElement;
    effect(() => root.setAttribute('data-bs-theme', this.dark() ? 'dark' : 'light'));
    inject(DestroyRef).onDestroy(() => root.removeAttribute('data-bs-theme'));
  }
}
