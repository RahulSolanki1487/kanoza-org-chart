# kanoza-orgchart-vue

Interactive org chart component for Vue 3.

**Not yet on npm.** `npm install kanoza-orgchart-vue kanoza-orgchart-core` will not work until the first release.
To try it now, pack it from a clone of the [repository](https://github.com/RahulSolanki1487/kanoza-org-chart) (the destination is any folder outside the clone):

```
git clone https://github.com/RahulSolanki1487/kanoza-org-chart.git
cd kanoza-org-chart
corepack pnpm install
corepack pnpm run build
corepack pnpm -C packages/core pack --pack-destination ../../../kanoza-tarballs
corepack pnpm -C packages/vue pack --pack-destination ../../../kanoza-tarballs
```

Then install both files in one command in your app:

```
npm install ../kanoza-tarballs/kanoza-orgchart-core-0.1.0.tgz ../kanoza-tarballs/kanoza-orgchart-vue-0.1.0.tgz
```

Peer dependency: `vue` 3.5.

## Usage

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

Props are the [options](https://github.com/RahulSolanki1487/kanoza-org-chart#options). Events are `nodeClick`, `expandChange` and `dataError`; the slot is
`#detail="{ person }"`. A template ref gives a `KanozaOrgChartHandle` with the [methods](https://github.com/RahulSolanki1487/kanoza-org-chart#methods).

## Good to know

- **Templates come from developers, never from end users.** `detailTemplate` is inserted as HTML as written; only the
  values are escaped. Custom content needs `enableCustomDetails`.
- Export includes expanded, loaded nodes only; remote photos need CORS.
- Dark theme: `data-bs-theme="dark"` on an ancestor. Bootstrap 5.3 is optional.
- No drag-and-drop, no virtualisation and no custom node card template.

Full reference (fields, lazy loading, search, options, events, methods, theming, keyboard, limits):
[project README](https://github.com/RahulSolanki1487/kanoza-org-chart#readme).

## Licence

MIT. The core depends on `d3-flextree`, which is licensed under the WTFPL.
