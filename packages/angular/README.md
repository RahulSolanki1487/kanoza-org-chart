# kanoza-orgchart-angular

Interactive org chart component for Angular.

![Org chart with the details panel open](https://raw.githubusercontent.com/RahulSolanki1487/kanoza-org-chart/main/docs/images/chart-panel.png)

## Install

```
npm install kanoza-orgchart-angular kanoza-orgchart-core
```

Peer dependencies: `@angular/core` and `@angular/common` 19 or later (built and tested with 19).

## Usage

Add the stylesheet to the `styles` of your build target in `angular.json`:

```json
"styles": ["node_modules/kanoza-orgchart-core/dist/styles.css", "src/styles.css"]
```

The component is standalone. It fills its parent, so give the parent a height.

```ts
import { Component, ViewChild } from '@angular/core';
import { KanozaOrgChartComponent, OrgDetailDirective } from 'kanoza-orgchart-angular';
import type {
  DataError,
  ExpandChangeEvent,
  FieldMap,
  LoadChildren,
  NodeClickEvent,
  SearchNodes,
} from 'kanoza-orgchart-angular';

@Component({
  selector: 'app-people',
  standalone: true,
  imports: [KanozaOrgChartComponent, OrgDetailDirective],
  template: `
    <button type="button" (click)="expandAll()">Expand all</button>
    <div style="height: 600px">
      <kanoza-orgchart
        [data]="rows"
        [fields]="fields"
        [initialDepth]="2"
        [loadChildren]="loadChildren"
        [searchNodes]="searchNodes"
        detailMode="panel"
        [enableCustomDetails]="true"
        (nodeClick)="onNodeClick($event)"
        (expandChange)="onExpandChange($event)"
        (dataError)="onDataError($event)"
      >
        <ng-template orgDetail let-person>
          <p>{{ person.name }} is our {{ person.title }}.</p>
        </ng-template>
      </kanoza-orgchart>
    </div>
  `,
})
export class PeopleComponent {
  @ViewChild(KanozaOrgChartComponent) chart?: KanozaOrgChartComponent;

  // Keep the same array: a new one rebuilds the chart.
  readonly rows = [
    { emp_id: 'E1', manager_id: null, full_name: 'Avery Stone', job_title: 'Chief Executive', reports: 2 },
    { emp_id: 'E2', manager_id: 'E1', full_name: 'Mira Okafor', job_title: 'VP Engineering', reports: 3 },
    { emp_id: 'E3', manager_id: 'E1', full_name: 'Jonas Berg', job_title: 'VP Operations', reports: 0 },
  ];

  readonly fields: FieldMap = {
    id: 'emp_id',
    parentId: 'manager_id',
    name: 'full_name',
    title: 'job_title',
    childCount: 'reports',
  };

  // Your own endpoints. E2 has a `reports` count but no rows yet, so expanding it calls this.
  // Arrow functions, so that `this` still works if you use it in them.
  readonly loadChildren: LoadChildren = async (parentId) => {
    const response = await fetch(`/api/people/${encodeURIComponent(parentId)}/reports`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  };

  // One row path per match, from a root down to the match.
  readonly searchNodes: SearchNodes = async (query) => {
    const response = await fetch(`/api/people/search?q=${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  };

  expandAll(): void {
    this.chart?.expandAll();
  }

  onNodeClick({ id, person }: NodeClickEvent): void {
    console.log(id, person.name);
  }

  onExpandChange({ ids, expanded }: ExpandChangeEvent): void {
    console.log(ids, expanded);
  }

  onDataError({ type, ids }: DataError): void {
    console.warn(type, ids);
  }
}
```

Inputs are the [options](https://github.com/RahulSolanki1487/kanoza-org-chart#options). Outputs are `nodeClick`, `expandChange` and `dataError`; the native template
is `<ng-template orgDetail let-person>`. The component instance has the [methods](https://github.com/RahulSolanki1487/kanoza-org-chart#methods).

## Good to know

- The build may warn that `canvg`, `html2canvas`, `core-js`, `raf` or `rgbcolor` "is not ESM". They come with jsPDF, the
  PDF export library, and are safe to list in `allowedCommonJsDependencies` in `angular.json`.
- **Templates come from developers, never from end users.** `detailTemplate` is inserted as HTML as written; only the
  values are escaped. Custom content needs `enableCustomDetails`.
- Export includes expanded, loaded nodes only; remote photos need CORS.
- Dark theme: `data-bs-theme="dark"` on an ancestor. Bootstrap 5.3 is optional.
- No drag-and-drop, no virtualisation and no custom node card template.

Full reference (fields, lazy loading, search, options, events, methods, theming, keyboard, limits):
[project README](https://github.com/RahulSolanki1487/kanoza-org-chart#readme).

## Licence

MIT. The core depends on `d3-flextree`, which is licensed under the WTFPL.
