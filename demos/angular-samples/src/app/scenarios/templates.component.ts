import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { KanozaOrgChartComponent, OrgDetailDirective } from 'kanoza-orgchart-angular';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

type Kind = 'ng-template' | 'string';

@Component({
  selector: 'sample-templates',
  standalone: true,
  imports: [KanozaOrgChartComponent, OrgDetailDirective, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Custom templates and escaping"
      todo="Click each card. Switch between the two kinds of template, and untick enableCustomDetails."
      expected="Custom content while enableCustomDetails is on, the standard field list while it is off. Markup in a name is shown as text: no image, no bold, no alert."
    >
      <div class="controls">
        <label>
          template
          <select (change)="setKind($event)">
            <option value="ng-template">&lt;ng-template orgDetail&gt;</option>
            <option value="string">detailTemplate string</option>
          </select>
        </label>
        <label><input type="checkbox" checked (change)="enabled.set(!enabled())" /> enableCustomDetails</label>
      </div>
      <div class="chart">
        <kanoza-orgchart
          [data]="rows"
          [enableCustomDetails]="enabled()"
          [detailTemplate]="kind() === 'string' ? htmlTemplate : undefined"
          (nodeClick)="log.nodeClick($event)"
          (expandChange)="log.expandChange($event)"
          (dataError)="log.dataError($event)"
        >
          <!-- A native template wins over detailTemplate, so it is only there when chosen. -->
          @if (kind() === 'ng-template') {
            <ng-template orgDetail let-person>
              <p><strong>{{ person.name }}</strong></p>
              <p>Angular template: {{ person.title }}</p>
            </ng-template>
          }
        </kanoza-orgchart>
      </div>
    </sample-scenario-page>
  `,
})
export class TemplatesComponent {
  readonly log = inject(EventLog);
  readonly kind = signal<Kind>('ng-template');
  readonly enabled = signal(true);

  /** Written by the developer, never by an end user. Only the {{values}} are escaped. */
  readonly htmlTemplate =
    '<p><strong>{{name}}</strong></p><p>HTML string template: {{title}}</p>' +
    '<p><a href="mailto:{{email}}">{{email}}</a></p><p><a href="{{website}}">Website</a></p>';

  readonly rows = [
    { id: '1', parentId: null, name: 'Vera Holt', title: 'Manager', email: 'vera@example.com', website: 'https://example.com' },
    {
      id: '2',
      parentId: '1',
      name: '<img src=x onerror=alert(1)> Mallory',
      title: '<b>not bold</b>',
      email: '"><script>alert(2)</script>',
      website: 'javascript:alert(3)',
    },
  ];

  setKind(event: Event): void {
    this.kind.set((event.target as HTMLSelectElement).value as Kind);
  }
}
