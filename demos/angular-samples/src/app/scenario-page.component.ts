import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { EventLog } from './event-log.service';

/**
 * The frame of every scenario: the note, optional controls (`<div class="controls">`), the chart
 * (`<div class="chart">`) and the event log. It holds no chart code.
 */
@Component({
  selector: 'sample-scenario-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="note">
      <h1>{{ heading }}</h1>
      <p><strong>What to do:</strong> {{ todo }}</p>
      <p><strong>What you should see:</strong> {{ expected }}</p>
    </header>
    <ng-content />
    <section class="log" aria-label="Event log">
      <header>
        <strong>Event log</strong>
        <button type="button" (click)="log.clear()">Clear</button>
      </header>
      <ol aria-live="polite">
        @for (entry of log.entries(); track entry.id) {
          <li>{{ entry.text }}</li>
        } @empty {
          <li>No events yet.</li>
        }
      </ol>
    </section>
  `,
})
export class ScenarioPageComponent {
  @Input({ required: true }) heading!: string;
  @Input({ required: true }) todo!: string;
  @Input({ required: true }) expected!: string;

  readonly log = inject(EventLog);
}
