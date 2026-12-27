import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import type { OnInit } from '@angular/core';
import { KanozaOrgChartComponent, OrgDetailDirective } from 'kanoza-orgchart-angular';
import type { DataError, ExpandChangeEvent } from 'kanoza-orgchart-angular';
import { demoDetailFields, demoDetailTemplate, demoFields, scenarioData } from '../../../shared';
import type { Scenario, ScenarioData } from '../../../shared';

@Component({
  selector: 'demo-chart',
  standalone: true,
  imports: [KanozaOrgChartComponent, OrgDetailDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: ':host { display: contents; }',
  template: `
    <div class="demo-controls">
      <button type="button" data-testid="demo-collapse-all" (click)="chart.collapseAll()">Collapse all</button>
      <button type="button" data-testid="demo-focus" (click)="chart.focusNode('E9')">Focus E9</button>
    </div>
    <div class="demo-chart">
      <kanoza-orgchart
        #chart
        [data]="source.data"
        [loadChildren]="source.loadChildren"
        [searchNodes]="source.searchNodes"
        [fields]="fields"
        [detailFields]="scenario.fields === 'custom' ? detailFields : undefined"
        [detailMode]="scenario.detail"
        [enableCustomDetails]="scenario.custom === '1'"
        [detailTemplate]="scenario.template === 'native' ? undefined : detailTemplate"
        [orientation]="scenario.orientation"
        [compact]="scenario.compact === '1'"
        [toolbar]="scenario.toolbar === '1'"
        [initialDepth]="scenario.depth"
        (nodeClick)="event.emit('nodeClick ' + $event.id)"
        (expandChange)="onExpandChange($event)"
        (dataError)="onDataError($event)"
      >
        @if (scenario.template !== 'html') {
          <ng-template orgDetail let-person>
            <div data-testid="demo-native-detail">
              <p>
                <strong>{{ person.name }}</strong>
                <br />
                Custom Angular view of {{ person.title }}
              </p>
            </div>
          </ng-template>
        }
      </kanoza-orgchart>
    </div>
  `,
})
export class ChartComponent implements OnInit {
  @Input({ required: true }) scenario!: Scenario;
  @Output() readonly event = new EventEmitter<string>();

  readonly fields = demoFields;
  readonly detailFields = demoDetailFields;
  readonly detailTemplate = demoDetailTemplate;
  /** A new `data` array rebuilds the chart, so it is made once; the parent remounts for other data. */
  source!: ScenarioData;

  ngOnInit(): void {
    this.source = scenarioData(this.scenario);
  }

  onExpandChange({ ids, expanded }: ExpandChangeEvent): void {
    this.event.emit(`${expanded ? 'expanded' : 'collapsed'} ${ids.join(', ')}`);
  }

  onDataError({ type, ids }: DataError): void {
    this.event.emit(`dataError ${type} ${ids.join(', ')}`);
  }
}
