# kanoza-org-chart

An interactive org chart for React, Vue 3 and Angular 19+: one framework-free core and three thin wrappers with the same
option, event and method names. Lazy loading, search, three detail views, dotted-line managers, vacancies, assistants,
keyboard navigation, dark theme and PNG/PDF export.

| Package | For |
|---|---|
| [`kanoza-orgchart-react`](packages/react/README.md) | React 18 or later |
| [`kanoza-orgchart-vue`](packages/vue/README.md) | Vue 3.5 |
| [`kanoza-orgchart-angular`](packages/angular/README.md) | Angular 19 or later (built and tested with 19) |
| [`kanoza-orgchart-core`](packages/core/README.md) | The logic and theme; used by the wrappers |

## About

Give the chart flat rows, each with an id and a manager's id, and it draws the organisation. All behaviour lives in one
TypeScript core, so React, Vue and Angular act the same. The project is for internal directories, HR tools and admin
screens that need a read-only org chart without a commercial licence.

## Screenshots

All names and contact details shown are fictitious.

![Org chart with the details panel open for the selected person](docs/images/chart-panel.png)

| Dark theme | Left-to-right layout |
|---|---|
| ![Org chart in the dark theme](docs/images/chart-dark.png) | ![Org chart laid out from left to right](docs/images/chart-horizontal.png) |

<img src="docs/images/chart-phone.png" alt="Phone view with the details in a bottom sheet" width="300">

## Install

Install the core and the wrapper for your framework (`react`, `vue` or `angular`):

```
npm install kanoza-orgchart-react kanoza-orgchart-core
```

### From a clone

To try changes that are not released yet, pack them:

```
git clone https://github.com/RahulSolanki1487/kanoza-org-chart.git
cd kanoza-org-chart
corepack pnpm install
corepack pnpm run build
corepack pnpm -C packages/core pack --pack-destination ../../../kanoza-tarballs
corepack pnpm -C packages/react pack --pack-destination ../../../kanoza-tarballs
```

Replace `react` with `vue` or `angular` if needed. In your app, install the core and wrapper files in one command:

```
npm install ../kanoza-tarballs/kanoza-orgchart-core-1.0.0.tgz ../kanoza-tarballs/kanoza-orgchart-react-1.0.0.tgz
```

The destination is relative to the package folder, so the files land next to the clone. Angular packs from its
`dist` folder, so give it one more level: `--pack-destination ../../../../kanoza-tarballs`.

## React

The chart fills its parent, so give the parent a height. Import the stylesheet once.

```tsx
import 'kanoza-orgchart-core/styles.css';
import { KanozaOrgChart } from 'kanoza-orgchart-react';
import type { FieldMap, KanozaOrgChartHandle, LoadChildren, OrgNode, SearchNodes } from 'kanoza-orgchart-react';
import { useRef } from 'react';

// Defined outside the component: a new `data` array rebuilds the chart.
const rows = [
  { emp_id: 'E1', manager_id: null, full_name: 'Avery Stone', job_title: 'Chief Executive', reports: 2 },
  { emp_id: 'E2', manager_id: 'E1', full_name: 'Mira Okafor', job_title: 'VP Engineering', reports: 3 },
  { emp_id: 'E3', manager_id: 'E1', full_name: 'Jonas Berg', job_title: 'VP Operations', reports: 0 },
];

const fields: FieldMap = {
  id: 'emp_id',
  parentId: 'manager_id',
  name: 'full_name',
  title: 'job_title',
  childCount: 'reports',
};

// Your own endpoints. E2 has a `reports` count but no rows yet, so expanding it calls this.
const loadChildren: LoadChildren = async (parentId) => {
  const response = await fetch(`/api/people/${encodeURIComponent(parentId)}/reports`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

// One row path per match, from a root down to the match.
const searchNodes: SearchNodes = async (query) => {
  const response = await fetch(`/api/people/search?q=${encodeURIComponent(query)}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

export function People() {
  const chart = useRef<KanozaOrgChartHandle>(null);

  return (
    <>
      <button type="button" onClick={() => chart.current?.expandAll()}>
        Expand all
      </button>
      <div style={{ height: 600 }}>
        <KanozaOrgChart
          ref={chart}
          data={rows}
          fields={fields}
          initialDepth={2}
          loadChildren={loadChildren}
          searchNodes={searchNodes}
          detailMode="panel"
          enableCustomDetails
          renderDetail={(person: OrgNode) => <p>{person.name} is our {person.title}.</p>}
          onNodeClick={({ id, person }) => console.log(id, person.name)}
          onExpandChange={({ ids, expanded }) => console.log(ids, expanded)}
          onDataError={({ type, ids }) => console.warn(type, ids)}
        />
      </div>
    </>
  );
}
```

Props are the [options](#options) below plus `renderDetail(person)`, `onNodeClick`, `onExpandChange` and `onDataError`.
The `ref` gives a `KanozaOrgChartHandle` with the [methods](#methods).

In a framework with server components (such as the Next.js app router), render the chart from a file that starts with
`'use client'`; the package does not add that directive itself.

## Vue

The chart fills its parent, so give the parent a height. Import the stylesheet once.

```vue
<script setup lang="ts">
import 'kanoza-orgchart-core/styles.css';
import { KanozaOrgChart } from 'kanoza-orgchart-vue';
import type {
  DataError,
  ExpandChangeEvent,
  FieldMap,
  KanozaOrgChartHandle,
  LoadChildren,
  NodeClickEvent,
  SearchNodes,
} from 'kanoza-orgchart-vue';
import { useTemplateRef } from 'vue';

// A constant: a new `data` array rebuilds the chart. To change the rows, pass a new array.
const rows = [
  { emp_id: 'E1', manager_id: null, full_name: 'Avery Stone', job_title: 'Chief Executive', reports: 2 },
  { emp_id: 'E2', manager_id: 'E1', full_name: 'Mira Okafor', job_title: 'VP Engineering', reports: 3 },
  { emp_id: 'E3', manager_id: 'E1', full_name: 'Jonas Berg', job_title: 'VP Operations', reports: 0 },
];

const fields: FieldMap = {
  id: 'emp_id',
  parentId: 'manager_id',
  name: 'full_name',
  title: 'job_title',
  childCount: 'reports',
};

// Your own endpoints. E2 has a `reports` count but no rows yet, so expanding it calls this.
const loadChildren: LoadChildren = async (parentId) => {
  const response = await fetch(`/api/people/${encodeURIComponent(parentId)}/reports`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

// One row path per match, from a root down to the match.
const searchNodes: SearchNodes = async (query) => {
  const response = await fetch(`/api/people/search?q=${encodeURIComponent(query)}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

const chart = useTemplateRef<KanozaOrgChartHandle>('chart');

const onNodeClick = ({ id, person }: NodeClickEvent) => console.log(id, person.name);
const onExpandChange = ({ ids, expanded }: ExpandChangeEvent) => console.log(ids, expanded);
const onDataError = ({ type, ids }: DataError) => console.warn(type, ids);
</script>

<template>
  <button type="button" @click="chart?.expandAll()">Expand all</button>
  <div style="height: 600px">
    <KanozaOrgChart
      ref="chart"
      :data="rows"
      :fields="fields"
      :initial-depth="2"
      :load-children="loadChildren"
      :search-nodes="searchNodes"
      detail-mode="panel"
      enable-custom-details
      @node-click="onNodeClick"
      @expand-change="onExpandChange"
      @data-error="onDataError"
    >
      <template #detail="{ person }">
        <p>{{ person.name }} is our {{ person.title }}.</p>
      </template>
    </KanozaOrgChart>
  </div>
</template>
```

Props are the [options](#options) below. Events are `nodeClick`, `expandChange` and `dataError`; the slot is
`#detail="{ person }"`. A template ref gives a `KanozaOrgChartHandle` with the [methods](#methods).

## Angular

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

Inputs are the [options](#options) below. Outputs are `nodeClick`, `expandChange` and `dataError`; the native template
is `<ng-template orgDetail let-person>`. The component instance has the [methods](#methods).


## Data and field mapping

`data` is a flat array of rows. `fields` maps a chart field to the property name in your rows; an omitted key uses the
chart field's own name.

| Field | Meaning |
|---|---|
| `id` | Required. A row without one is skipped silently. |
| `parentId` | The manager's id; empty for a root. Several roots are allowed. |
| `dottedParentIds` | Extra dotted-line managers: an array or a comma-separated string. |
| `type` | `person` (default), `vacant` or `assistant`. |
| `name`, `title`, `department` | Card text; also what the built-in search looks at. |
| `photo` | Image URL. Without one the card shows initials. |
| `childCount` | Direct reports, vacancies included and assistants excluded. Needed for lazy loading. |
| `employeeId`, `email`, `phone`, `location`, `joiningDate` | Shown in the details. Without `employeeId` the id is shown. |

Bad data never throws. It raises `dataError`: an `orphan` (unknown parent) is shown as a root, the first row of a
`duplicate` id wins, and a `cycle` is broken so that one of its members becomes a root.

Keep the `data` array the same between renders. A new array rebuilds the chart (nodes that remain stay expanded and
selected); changing the array in place is not noticed.

## Lazy loading and search

**Lazy loading.** Give `loadChildren(parentId)`, returning a promise of all direct children, and a `childCount` per row.
A node whose count is higher than its loaded non-assistant reports gets a toggle that loads them. Returned rows without
a parent id go under `parentId`. Each node is loaded once; a failed load shows a message and is retried on the next
expand. `expandAll` loads level by level, at most 100 requests per call, 6 at a time.

**Search.** Without `searchNodes`, the toolbar searches the name, title and department of the *loaded* rows, ignoring
case and accents. With `searchNodes(query)`, your server is asked instead: return one array of rows per match, from a
root down to the match. Missing managers are added to the chart when a result is chosen. Typing is debounced (250 ms),
late answers are ignored, answers are cached until `data` changes, and at most 50 results are listed.

## Details

Clicking a card selects it and shows its details. `detailMode` is `'panel'` (default, a side panel), `'popover'`
(beside the card) or `'inline'` (inside the card). In windows narrower than 600 px the panel and popover become a bottom
sheet.

The default lines are Employee ID, Email, Phone, Department, Location, Manager and Joining date. Lines without a value
are left out. Valid email addresses and phone numbers become `mailto:` and `tel:` links, and ISO dates (`2024-03-01`)
are shown as `1 Mar 2024`. `detailFields` replaces the list:

```ts
const detailFields = [
  { key: 'title', label: 'Role' },
  { key: 'manager', label: 'Reports to' },
  { key: 'cost_centre', label: 'Cost centre' }, // any property of your row
  { key: 'email', label: 'Email', type: 'email' as const },
];
```

`key` is a chart field (also `id` and `manager`) or a property name in your row. `type` is `text`, `email`, `phone` or
`date`.

## Custom detail templates

Custom content is used only when `enableCustomDetails` is `true`. Then a native template (React `renderDetail`, Vue
`#detail`, Angular `orgDetail`) wins over the `detailTemplate` HTML string, which wins over the field list.

```ts
const detailTemplate = '<h3>{{name}}</h3><p>{{title}}, {{department}}</p><a href="mailto:{{email}}">{{email}}</a>';
```

`{{key}}` takes the same keys as `detailFields`; an unknown key is empty. There are no loops or conditions.

**Security rule: templates come from developers, never from end users.** `detailTemplate` is inserted as HTML exactly as
you wrote it, so never build it from user input, a database field or a URL. The *values* that fill it are treated as
untrusted:

- they are HTML-escaped in text and attributes;
- in URL attributes they are dropped if they would give a scheme other than `http`, `https`, `mailto` or `tel`;
- they are dropped in scripts, styles, comments, event handlers, `style` and `srcdoc` attributes, and tag or attribute
  names.

In a native template your framework does the escaping; do not pass row values to `dangerouslySetInnerHTML`, `v-html` or
`[innerHTML]`.

## Options

| Option | Type | Default | Meaning |
|---|---|---|---|
| `data` | `object[]` | required | The rows. |
| `fields` | `FieldMap` | field names | Maps chart fields to row properties. |
| `detailFields` | `FieldDef[]` | standard list | Lines in the details. |
| `detailMode` | `'panel' \| 'popover' \| 'inline'` | `'panel'` | Where details appear. |
| `enableCustomDetails` | `boolean` | `false` | Allows custom templates. |
| `detailTemplate` | `string` | none | HTML template for the details. |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | Direction of the tree. The toolbar can switch it. |
| `compact` | `boolean` | `false` | Stacks teams that have no visible reports of their own. |
| `initialDepth` | `number` | all levels | Levels shown at first. |
| `loadChildren` | `(parentId) => Promise<rows>` | none | Lazy loading. |
| `searchNodes` | `(query) => Promise<rows[]>` | none | Server search. |
| `toolbar` | `boolean` | `true` | Search, orientation, expand all, fit and export. Zoom buttons always show. |

## Events

| Event | React prop | Payload | When |
|---|---|---|---|
| `nodeClick` | `onNodeClick` | `{ id, person }` | A card is activated. |
| `expandChange` | `onExpandChange` | `{ ids, expanded }` | Nodes are expanded or collapsed. |
| `dataError` | `onDataError` | `{ type, ids }` | `type` is `orphan`, `duplicate` or `cycle`. |

`person` has the mapped fields (`person.name`, `person.title` and so on) and your original row as `person.row`.

## Methods

| Method | Effect |
|---|---|
| `fit()` | Shows the whole chart. |
| `focusNode(id)` | Expands the managers above a loaded node and centres it. |
| `expandAll()` | Expands everything, loading lazy children up to the limit above. |
| `collapseAll()` | Shows the roots only. |
| `exportAs('png' \| 'pdf')` | Downloads `org-chart.png` or `org-chart.pdf`. Returns a promise that rejects on failure. |

## Theming

The theme is plain CSS with `kanoza-` class names. Bootstrap is **optional**: with Bootstrap 5.3 the colours and font
follow its `--bs-*` variables; without it, built-in values are used.

**Dark theme:** set `data-bs-theme="dark"` on the page or any ancestor of the chart. It does not follow
`prefers-color-scheme` by itself.

Override the variables in a stylesheet loaded after the chart's:

```css
.kanoza-orgchart {
  --kanoza-accent: #0f766e;
  --kanoza-card-width: 220px;
}

[data-bs-theme='dark'] .kanoza-orgchart {
  --kanoza-accent: #2dd4bf;
  --kanoza-focus: #2dd4bf;
}
```

| Group | Variables (prefix `--kanoza-`) |
|---|---|
| Text | `font`, `text`, `muted`, `label`, `link` |
| Surfaces | `canvas`, `surface`, `hover`, `border`, `row-border`, `shadow` |
| Accent | `accent`, `on-accent`, `focus` |
| Cards | `card-width`, `card-height`, `radius`, `avatar-bg`, `avatar-text`, `vacant-border` |
| States and lines | `match-bg`, `match-border`, `error`, `connector`, `dotted` |
| Sizes | `touch`, `toolbar-height`, `panel-width` |

## Keyboard and accessibility

The cards form an ARIA tree with one tab stop; the search box is a combobox. Arrow keys below are for the vertical
chart; in the horizontal chart they turn with it.

| Key | On a card |
|---|---|
| Down (horizontal: Right) | Expand, or move to the first report |
| Up (horizontal: Left) | Collapse, or move to the manager |
| Left / Right (horizontal: Up / Down) | Previous or next peer in the team |
| Home / End | First or last visible card |
| Enter / Space | Select and open the details |
| Escape | Close the search results, otherwise the details |

In the search box, Up and Down move through results, Enter chooses one, and Escape closes the list and then clears the
text. The interface text is English only.

## Export

PNG and PDF contain the whole chart as it is **expanded now**, whatever the pan and zoom. Collapsed and unloaded nodes
are not included; expand them first. Remote photos must be served with CORS headers, or the card shows initials in the
file. Very large charts are scaled down to fit browser canvas limits, so text can become small. The export libraries
(`html-to-image`, `jspdf`) are loaded on the first export only.

## Server-side rendering

Each built package imports in plain Node without `window` or `document` (checked by local CI). Pan, zoom, measuring and
export start in the browser. Full server rendering with hydration is not covered by the tests.

## Size and limits

- The tests draw 200 cards in under 1 s. There is **no virtualisation**: every visible card is in the DOM, so for large
  organisations use `initialDepth` and lazy loading.
- No drag-and-drop or editing: the chart is read-only.
- No custom node card template. Custom templates apply to the details only.

## Demos

One demo per framework shows the same fictitious data. See [demos/README.md](demos/README.md).

```
corepack pnpm install
corepack pnpm run build
corepack pnpm --filter kanoza-demo-react run dev
```

## Development and local CI

Needs Node `^20.19.0` or `>=22.12.0`; pnpm comes through Corepack, with no global install.

```
corepack pnpm run ci
```

It runs a frozen install, lint, type check, unit tests, build, package checks (import without a DOM, tarball contents),
installs Playwright's Chromium into `node_modules`, and runs the browser tests against all three demos. It stops at the
first failure.

See [RELEASING.md](RELEASING.md) to publish and [CHANGELOG.md](CHANGELOG.md) for what changed.

## Licence

[MIT](LICENSE).

**Third-party note:** the layout uses [`d3-flextree`](https://github.com/Klortho/d3-flextree), which is licensed under
the WTFPL, not MIT or ISC. Check that your licence policy allows it. The other runtime dependencies keep their own
licences.
