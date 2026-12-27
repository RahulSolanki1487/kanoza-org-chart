import { ChangeDetectionStrategy, Component, ViewChild, inject } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import type { ExportFormat } from 'kanoza-orgchart-angular';
import { demoFields, sampleRows } from '../../../../shared';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-methods',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Methods and export"
      todo="Press collapseAll, then focusNode E9, expandAll, fit, and the two export buttons."
      expected="focusNode opens the branches above Tariq Haddad and centres the card. The exports download org-chart.png and org-chart.pdf with what is expanded."
    >
      <div class="controls">
        <button type="button" (click)="chart.fit()">fit()</button>
        <button type="button" (click)="chart.focusNode('E9')">focusNode('E9')</button>
        <button type="button" (click)="chart.expandAll()">expandAll()</button>
        <button type="button" (click)="chart.collapseAll()">collapseAll()</button>
        <button type="button" (click)="export('png')">exportAs('png')</button>
        <button type="button" (click)="export('pdf')">exportAs('pdf')</button>
      </div>
      <div class="chart">
        <kanoza-orgchart
          #chart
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
export class MethodsComponent {
  @ViewChild(KanozaOrgChartComponent) private chart!: KanozaOrgChartComponent;

  readonly log = inject(EventLog);
  readonly rows = sampleRows;
  readonly fields = demoFields;

  async export(format: ExportFormat): Promise<void> {
    try {
      await this.chart.exportAs(format);
      this.log.add(`exportAs ${format} done`);
    } catch (error) {
      this.log.add(`exportAs ${format} failed: ${String(error)}`);
    }
  }
}
