import { ChangeDetectionStrategy, Component, computed, effect, signal } from '@angular/core';
import { SCENARIO_CHOICES, parseScenario } from '../../../shared';
import type { ScenarioKey } from '../../../shared';
import { ChartComponent } from './chart.component';

const CONTROLS: readonly ScenarioKey[] = ['mode', 'detail', 'custom', 'template', 'compact', 'toolbar', 'theme'];

@Component({
  selector: 'demo-root',
  standalone: true,
  imports: [ChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="demo">
      <div class="demo-controls">
        @for (key of controls; track key) {
          <label
            >{{ key + ' ' }}<select [attr.data-testid]="'demo-' + key" (change)="change(key, $event)">
              @for (value of choices[key]; track value) {
                <option [selected]="value === scenario()[key]">{{ value }}</option>
              }
            </select></label
          >
        }
        <output data-testid="demo-event">{{ lastEvent() }}</output>
      </div>
      @for (chart of chartKeys(); track chart) {
        <demo-chart [scenario]="scenario()" (event)="lastEvent.set($event)" />
      }
    </main>
  `,
})
export class AppComponent {
  readonly controls = CONTROLS;
  readonly choices = SCENARIO_CHOICES;
  readonly query = signal(window.location.search);
  readonly scenario = computed(() => parseScenario(this.query()));
  /** One key; a new one remounts the chart. */
  readonly chartKeys = computed(() => [`${this.scenario().mode} ${this.scenario().errors}`]);
  readonly lastEvent = signal('');

  constructor() {
    effect(() => {
      document.documentElement.dataset.bsTheme = this.scenario().theme;
    });
  }

  change(key: ScenarioKey, event: Event): void {
    const params = new URLSearchParams(this.query());
    params.set(key, (event.target as HTMLSelectElement).value);
    window.history.replaceState(null, '', `?${params}`);
    this.query.set(`?${params}`);
  }
}
