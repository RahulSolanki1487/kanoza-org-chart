import { toRows, type RowSeed } from './rows';
import type { DemoRow } from './types';

// L1 is the root; only its direct reports are loaded at first. L3 and L4 load on expand.
const seeds: RowSeed[] = [
  { id: 'L1', manager: null, name: 'Elena Marsh', title: 'Regional Director', department: 'Sales' },
  { id: 'L2', manager: 'L1', name: 'Theo Quill', title: 'Assistant to the Director', department: 'Sales', type: 'assistant' },
  { id: 'L3', manager: 'L1', name: 'Marcus Lin', title: 'Sales Manager', department: 'Sales' },
  { id: 'L4', manager: 'L1', name: 'Ingrid Sol', title: 'Support Manager', department: 'Support' },
  { id: 'L5', manager: 'L3', name: 'Farah Aziz', title: 'Team Lead', department: 'Sales' },
  { id: 'L6', manager: 'L3', name: 'Open position', title: 'Account Executive', department: 'Sales', type: 'vacant' },
  { id: 'L7', manager: 'L4', name: 'Noah Kim', title: 'Support Specialist', department: 'Support', dotted: 'L3' },
  { id: 'L8', manager: 'L5', name: 'Clara Novak', title: 'Account Executive', department: 'Sales' },
  { id: 'L9', manager: 'L5', name: 'Owen Reyes', title: 'Sales Associate', department: 'Sales' },
];

const allRows = toRows(seeds);
const byId = new Map(allRows.map((row) => [row.emp_id, row]));

/** Rows to pass as `data` before anything is expanded. */
export const lazyRows: DemoRow[] = allRows.filter((row) => row.manager_id === null || row.manager_id === 'L1');

export type Delay = (ms: number) => Promise<void>;

const timeout: Delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function pathTo(row: DemoRow): DemoRow[] {
  const manager = row.manager_id === null ? undefined : byId.get(row.manager_id);
  return manager ? [...pathTo(manager), row] : [row];
}

/** A fake server. Pass a `delay` to control timing in tests. */
export function createLazyApi(delay: Delay = timeout, latencyMs = 400) {
  return {
    async loadChildren(id: string): Promise<DemoRow[]> {
      await delay(latencyMs);
      return allRows.filter((row) => row.manager_id === id);
    },
    /** One root-to-match row path per match, matching name or title. */
    async searchNodes(query: string): Promise<DemoRow[][]> {
      await delay(latencyMs);
      const needle = query.trim().toLowerCase();
      if (!needle) return [];
      return allRows
        .filter((row) => `${row.full_name} ${row.job_title}`.toLowerCase().includes(needle))
        .map(pathTo);
    },
  };
}
