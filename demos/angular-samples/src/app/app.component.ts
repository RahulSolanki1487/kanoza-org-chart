import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { EventLog } from './event-log.service';
import { SCENARIOS } from './scenarios';
import type { Scenario } from './scenarios';

@Component({
  selector: 'sample-root',
  standalone: true,
  imports: [NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="app">
      <button type="button" class="menu" [attr.aria-expanded]="menuOpen()" (click)="menuOpen.set(!menuOpen())">
        ☰ Scenarios: {{ current().label }}
      </button>
      <nav class="sidebar" [class.sidebar--open]="menuOpen()" aria-label="Scenarios">
        @for (scenario of scenarios; track scenario.label) {
          <button
            type="button"
            [attr.aria-current]="scenario === current() ? 'page' : null"
            (click)="open(scenario)"
          >
            {{ scenario.label }}
          </button>
        }
      </nav>
      <main class="content">
        <ng-container *ngComponentOutlet="current().component" />
      </main>
    </div>
  `,
})
export class AppComponent {
  private readonly log = inject(EventLog);

  readonly scenarios = SCENARIOS;
  readonly current = signal<Scenario>(SCENARIOS[0]!);
  readonly menuOpen = signal(false);

  open(scenario: Scenario): void {
    this.log.clear();
    this.current.set(scenario);
    this.menuOpen.set(false);
  }
}
