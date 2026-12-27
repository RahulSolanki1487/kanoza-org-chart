# kanoza-orgchart-react

Interactive org chart component for React.

**Not yet on npm.** `npm install kanoza-orgchart-react kanoza-orgchart-core` will not work until the first release.
To try it now, pack it from a clone of the [repository](https://github.com/RahulSolanki1487/kanoza-org-chart) (the destination is any folder outside the clone):

```
git clone https://github.com/RahulSolanki1487/kanoza-org-chart.git
cd kanoza-org-chart
corepack pnpm install
corepack pnpm run build
corepack pnpm -C packages/core pack --pack-destination ../../../kanoza-tarballs
corepack pnpm -C packages/react pack --pack-destination ../../../kanoza-tarballs
```

Then install both files in one command in your app:

```
npm install ../kanoza-tarballs/kanoza-orgchart-core-0.1.0.tgz ../kanoza-tarballs/kanoza-orgchart-react-0.1.0.tgz
```

Peer dependencies: `react` and `react-dom` 18 or later.

## Usage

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

Props are the [options](https://github.com/RahulSolanki1487/kanoza-org-chart#options) plus `renderDetail(person)`, `onNodeClick`, `onExpandChange` and `onDataError`.
The `ref` gives a `KanozaOrgChartHandle` with the [methods](https://github.com/RahulSolanki1487/kanoza-org-chart#methods).

In a framework with server components (such as the Next.js app router), render the chart from a file that starts with
`'use client'`; the package does not add that directive itself.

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
