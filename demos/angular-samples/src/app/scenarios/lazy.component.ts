import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import type { LoadChildren, SearchNodes } from 'kanoza-orgchart-angular';
import { createLazyApi, demoFields, lazyRows } from '../../../../shared';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

@Component({
  selector: 'sample-lazy',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Lazy loading and lazy search"
      todo="Press + on Marcus Lin. Tick 'Fail the next request', press + on Ingrid Sol, then press + again. Reload the chart, search 'clara'; tick the box and search 'owen', then type it again."
      expected="A spinner, then the reports. A failed load shows 'Could not load. Press + to retry.' and the second press works. Search opens the path to people that were never loaded; a failed search says so, and typing again retries."
    >
      <div class="controls">
        <label><input type="checkbox" [checked]="failNext()" (change)="failNext.set(!failNext())" /> Fail the next request</label>
        <button type="button" (click)="reload()">Reload chart</button>
      </div>
      <div class="chart">
        @for (chart of [version()]; track chart) {
          <kanoza-orgchart
            [data]="rows"
            [fields]="fields"
            [loadChildren]="loadChildren"
            [searchNodes]="searchNodes"
            (nodeClick)="log.nodeClick($event)"
            (expandChange)="log.expandChange($event)"
            (dataError)="log.dataError($event)"
          />
        }
      </div>
    </sample-scenario-page>
  `,
})
export class LazyComponent {
  readonly log = inject(EventLog);
  /** Only the root and its direct reports; the rest comes from the "server". */
  readonly rows = lazyRows;
  readonly fields = demoFields;
  readonly failNext = signal(false);
  readonly version = signal(0);

  /** A fake server. In your app, these two functions call your own endpoints. */
  private readonly api = createLazyApi(undefined, 800);

  // Arrow functions, so that `this` works when the chart calls them.
  readonly loadChildren: LoadChildren = (id) => this.request(`loadChildren ${id}`, () => this.api.loadChildren(id));
  readonly searchNodes: SearchNodes = (query) =>
    this.request(`searchNodes "${query}"`, () => this.api.searchNodes(query));

  reload(): void {
    this.log.clear();
    this.version.update((version) => version + 1);
  }

  private async request<T>(name: string, send: () => Promise<T>): Promise<T> {
    const fail = this.failNext();
    this.failNext.set(false);
    this.log.add(`${name}…`);
    const result = await send();
    this.log.add(`${name} ${fail ? 'failed (on purpose)' : 'done'}`);
    if (fail) throw new Error('Sample failure');
    return result;
  }
}
