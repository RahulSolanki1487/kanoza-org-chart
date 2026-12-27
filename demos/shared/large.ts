import { toRows, type RowSeed } from './rows';
import type { DemoRow } from './types';

const first = ['Alex', 'Bina', 'Cole', 'Dara', 'Emre', 'Faye', 'Gita', 'Hugo', 'Ines', 'Jude', 'Kira', 'Luca', 'Maya', 'Nico', 'Orla', 'Pax', 'Quin', 'Rosa', 'Sven', 'Tova'];
const last = ['Ash', 'Brook', 'Cedar', 'Dale', 'Elm', 'Fern', 'Glen', 'Heath', 'Isle', 'Juniper', 'Knoll'];
const departments = ['Engineering', 'Operations', 'Sales', 'Finance', 'People'];

/** Deterministic tree: one root, five department heads, then about four reports each. */
export function generateRows(count = 200): DemoRow[] {
  const seeds: RowSeed[] = [];
  for (let i = 0; i < count; i++) {
    const manager = i === 0 ? null : i <= 5 ? 0 : 1 + Math.floor((i - 6) / 4);
    // Heads are 1..5; everyone below stays in their head's department.
    let head = i;
    while (head > 5) head = 1 + Math.floor((head - 6) / 4);
    const vacant = i > 5 && i % 37 === 0;
    const assistant = i > 5 && i % 53 === 0;
    seeds.push({
      id: `G${i + 1}`,
      manager: manager === null ? null : `G${manager + 1}`,
      name: vacant ? 'Open position' : `${first[i % first.length]} ${last[i % last.length]}`,
      title: i === 0 ? 'Managing Director' : i <= 5 ? 'Department Head' : assistant ? 'Assistant' : 'Specialist',
      department: i === 0 ? 'Leadership' : departments[head - 1]!,
      type: vacant ? 'vacant' : assistant ? 'assistant' : 'person',
    });
  }
  return toRows(seeds);
}

export const largeRows = generateRows();
