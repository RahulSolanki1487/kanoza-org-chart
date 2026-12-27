import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import { demoFields, sampleRows } from '../../../../shared';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-keyboard',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Keyboard"
      todo="Press Tab until a card has a focus ring, then try the keys listed below without the mouse."
      expected="Focus follows the keys, the chart pans to keep the card in sight, and Tab leaves the tree from any card."
    >
      <div class="controls">
        <span><kbd>↓</kbd> open, then go to the first report</span>
        <span><kbd>↑</kbd> close, or go to the manager</span>
        <span><kbd>←</kbd> <kbd>→</kbd> previous or next in the team</span>
        <span><kbd>Home</kbd> <kbd>End</kbd> first or last card</span>
        <span><kbd>Enter</kbd> or <kbd>Space</kbd> details</span>
        <span><kbd>Escape</kbd> close details</span>
        <span>In a horizontal chart the arrows turn with it.</span>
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
export class KeyboardComponent {
  readonly log = inject(EventLog);
  readonly rows = sampleRows;
  readonly fields = demoFields;
}
