import type { DemoRow } from './types';

export interface RowSeed {
  id: string;
  manager: string | null;
  name: string;
  title: string;
  department: string;
  type?: DemoRow['position_type'];
  dotted?: string;
}

const locations = ['Harbourview', 'Northfield', 'Lakeside', 'Remote'];

/** Fills in the derived contact columns. Phone numbers use the fictional 555-01xx range. */
export function toRows(seeds: readonly RowSeed[]): DemoRow[] {
  const reports = new Map<string, number>();
  for (const { manager, type } of seeds) {
    if (manager !== null && type !== 'assistant') reports.set(manager, (reports.get(manager) ?? 0) + 1);
  }
  return seeds.map((seed, index) => {
    const type = seed.type ?? 'person';
    const vacant = type === 'vacant';
    const slug = seed.name.toLowerCase().replace(/[^a-z0-9]+/g, '.');
    const month = String((index % 12) + 1).padStart(2, '0');
    const day = String((index % 28) + 1).padStart(2, '0');
    return {
      emp_id: seed.id,
      manager_id: seed.manager,
      dotted_manager_ids: seed.dotted ?? '',
      position_type: type,
      full_name: seed.name,
      job_title: seed.title,
      department: seed.department,
      photo_url: '',
      child_count: reports.get(seed.id) ?? 0,
      employee_code: vacant ? '' : `KZ-${String(1001 + index)}`,
      email: vacant ? '' : `${slug}.${seed.id.toLowerCase()}@example.com`,
      phone: vacant ? '' : `+1-${202 + Math.floor(index / 100)}-555-01${String(index % 100).padStart(2, '0')}`,
      location: locations[index % locations.length]!,
      joining_date: vacant ? '' : `${2015 + (index % 11)}-${month}-${day}`,
    };
  });
}
