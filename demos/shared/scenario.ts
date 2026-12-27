/**
 * What a demo shows, read from the URL query, so that the same Playwright tests run against every demo.
 *
 * | param       | values (first is the default)  | effect                                                |
 * |-------------|--------------------------------|-------------------------------------------------------|
 * | mode        | full, lazy, large              | sample data, lazy branch with fake server, 200 nodes  |
 * | detail      | panel, popover, inline         | `detailMode`                                          |
 * | custom      | 0, 1                           | `enableCustomDetails`                                 |
 * | template    | both, native, html             | which templates are passed; the native one wins       |
 * | compact     | 0, 1                           | `compact`                                             |
 * | toolbar     | 1, 0                           | `toolbar`                                             |
 * | orientation | vertical, horizontal           | `orientation`                                         |
 * | depth       | a number (none: all levels)    | `initialDepth`                                        |
 * | fields      | standard, custom               | custom passes `detailFields`                          |
 * | errors      | 0, 1                           | adds a duplicate row, for `dataError`                 |
 * | theme       | light, dark                    | `data-bs-theme` on the page                           |
 * | photos      | 0, 1                           | gives E3 a missing photo and E5 a working one         |
 * | fail        | ids, comma separated (lazy)    | the first load of these ids is rejected               |
 * | latency     | milliseconds, 400 (lazy)       | delay of the fake server                              |
 */
import { largeRows } from './large';
import { createLazyApi, lazyRows } from './lazy';
import { sampleRows } from './sample';
import type { DemoRow } from './types';

const CHOICES = {
  mode: ['full', 'lazy', 'large'],
  detail: ['panel', 'popover', 'inline'],
  custom: ['0', '1'],
  template: ['both', 'native', 'html'],
  compact: ['0', '1'],
  toolbar: ['1', '0'],
  orientation: ['vertical', 'horizontal'],
  fields: ['standard', 'custom'],
  errors: ['0', '1'],
  theme: ['light', 'dark'],
  photos: ['0', '1'],
} as const;

export type ScenarioKey = keyof typeof CHOICES;
export const SCENARIO_CHOICES: Readonly<{ [K in ScenarioKey]: readonly (typeof CHOICES)[K][number][] }> = CHOICES;

export type Scenario = { readonly [K in ScenarioKey]: (typeof CHOICES)[K][number] } & {
  readonly depth: number | undefined;
  readonly fail: readonly string[];
  readonly latency: number;
};

export function parseScenario(search: string): Scenario {
  const params = new URLSearchParams(search);
  const choices = Object.fromEntries(
    Object.entries(CHOICES).map(([key, values]) => {
      const given = params.get(key);
      return [key, (values as readonly string[]).includes(given ?? '') ? given : values[0]];
    }),
  ) as Pick<Scenario, ScenarioKey>;
  return {
    ...choices,
    depth: Number(params.get('depth')) || undefined,
    fail: params.get('fail')?.split(',') ?? [],
    latency: params.has('latency') ? Number(params.get('latency')) || 0 : 400,
  };
}

export const demoDetailTemplate =
  '<div data-testid="demo-html-detail"><p><strong>{{name}}</strong><br>{{title}}, {{department}}</p>' +
  '<a class="kanoza-details-link" href="mailto:{{email}}">{{email}}</a></div>';

export const demoDetailFields = [
  { key: 'title', label: 'Role' },
  { key: 'manager', label: 'Reports to' },
  { key: 'email', label: 'Email', type: 'email' as const },
];

const PHOTOS: ReadonlyMap<string, string> = new Map([
  ['E3', 'https://photos.invalid/missing.png'],
  [
    'E5',
    'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40"/></svg>',
  ],
]);

const withPhotos = (rows: readonly DemoRow[]): DemoRow[] =>
  rows.map((row) => ({ ...row, photo_url: PHOTOS.get(row.emp_id) ?? row.photo_url }));

/** A loader whose first call for each of `ids` is rejected. */
function failOnce<T>(load: (id: string) => Promise<T>, ids: readonly string[]): (id: string) => Promise<T> {
  const failing = new Set(ids);
  return async (id) => {
    const rows = await load(id);
    if (failing.delete(id)) throw new Error(`Demo failure for ${id}`);
    return rows;
  };
}

export interface ScenarioData {
  readonly data: readonly DemoRow[];
  readonly loadChildren?: (id: string) => Promise<DemoRow[]>;
  readonly searchNodes?: (query: string) => Promise<DemoRow[][]>;
}

/** Call once per chart and keep the result: a new `data` array rebuilds the chart. */
export function scenarioData({ mode, errors, photos, fail, latency }: Scenario): ScenarioData {
  const withErrors = (rows: readonly DemoRow[]) => (errors === '1' ? [...rows, rows[0]!] : rows);
  if (mode === 'large') return { data: withErrors(largeRows) };
  if (mode === 'full') return { data: withErrors(photos === '1' ? withPhotos(sampleRows) : sampleRows) };
  const api = createLazyApi(undefined, latency);
  return { data: withErrors(lazyRows), loadChildren: failOnce(api.loadChildren, fail), searchNodes: api.searchNodes };
}
