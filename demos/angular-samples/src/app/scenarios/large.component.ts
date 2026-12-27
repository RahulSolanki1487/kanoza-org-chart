import { ChangeDetectionStrategy, Component, NgZone, afterNextRender, inject, signal } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import { demoFields, largeRows } from '../../../../shared';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-large',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="200 people"
      todo="Read the render time. Pan, zoom, press Fit, search, collapse and expand all."
      expected="200 cards, and the chart stays responsive. The time is from creating the page to the second frame after rendering, on the development server."
    >
      <div class="controls">
        <output>{{ renderTime() === null ? 'Rendering…' : 'Rendered in ' + renderTime() + ' ms' }}</output>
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
export class LargeComponent {
  readonly log = inject(EventLog);
  readonly rows = largeRows;
  readonly fields = demoFields;
  readonly renderTime = signal<number | null>(null);

  constructor() {
    const start = performance.now();
    const zone = inject(NgZone);
    afterNextRender(() => {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => zone.run(() => this.renderTime.set(Math.round(performance.now() - start)))),
      );
    });
  }
}
