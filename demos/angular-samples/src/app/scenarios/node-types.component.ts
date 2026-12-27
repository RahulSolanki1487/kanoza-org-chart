import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { KanozaOrgChartComponent } from 'kanoza-orgchart-angular';
import { EventLog } from '../event-log.service';
import { ScenarioPageComponent } from '../scenario-page.component';

/** A drawn placeholder "photo", so that the sample needs no image files. */
const portrait = (background: string): string =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80">' +
      `<rect width="80" height="80" fill="${background}"/>` +
      '<circle cx="40" cy="30" r="15" fill="#fff"/><path d="M12 80c0-38 56-38 56 0z" fill="#fff"/></svg>',
  );

@Component({
  selector: 'sample-node-types',
  standalone: true,
  imports: [KanozaOrgChartComponent, ScenarioPageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <sample-scenario-page
      heading="Node types"
      todo="Compare the cards and follow the dashed lines. Click the vacancy and the assistant."
      expected="A photo on two cards, initials on the others; a dashed 'Open position' card; an 'Assistant' badge; dashed dotted-manager lines and a legend. 'Broken Photo' points at a missing image and shows its initials."
    >
      <div class="chart">
        <kanoza-orgchart
          [data]="rows"
          (nodeClick)="log.nodeClick($event)"
          (expandChange)="log.expandChange($event)"
          (dataError)="log.dataError($event)"
        />
      </div>
    </sample-scenario-page>
  `,
})
export class NodeTypesComponent {
  readonly log = inject(EventLog);

  // These rows use the chart's own field names, so no `fields` map is needed.
  readonly rows = [
    { id: '1', parentId: null, name: 'Iris Vance', title: 'Director', photo: portrait('#3d6fb4') },
    { id: '2', parentId: '1', type: 'assistant', name: 'Pat Ember', title: 'Assistant' },
    { id: '3', parentId: '1', name: 'Kofi Larkin', title: 'Design Lead', photo: portrait('#7a4fa3') },
    { id: '4', parentId: '1', name: 'Juno Park', title: 'Build Lead' },
    { id: '5', parentId: '3', type: 'vacant', name: 'Open position', title: 'Designer' },
    { id: '6', parentId: '4', name: 'Ravi Moss', title: 'Developer', dottedParentIds: '3' },
    { id: '7', parentId: '4', name: 'Broken Photo', title: 'Developer', photo: 'data:image/png;base64,AAAA' },
  ];
}
