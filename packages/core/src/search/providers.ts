import type { SearchResult } from '../store';
import { mapRow } from '../tree';
import type { FieldMap, OrgNode, OrgTree, SearchNodes, SearchPath } from '../types';

export interface SearchMatch extends SearchResult {
  /** Rows to add before the match can be shown; empty when it is loaded. */
  readonly path: SearchPath;
}

/** Finds people. `query` is trimmed and not empty. Rejects when the search failed. */
export type SearchProvider = (query: string) => Promise<readonly SearchMatch[]>;

function toMatch({ id, name, title, department }: OrgNode, path: SearchPath): SearchMatch {
  const [label = id, ...rest] = [name, title, department].filter(Boolean);
  return { id, label, subtitle: rest.join(' · '), path };
}

/** Lower case without accents, so that "novak" finds "Novák". */
const fold = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Searches name, title and department for all words of the query. Matches in the name come first. */
export function searchTree({ nodes }: OrgTree, query: string): SearchMatch[] {
  const needle = fold(query);
  const words = needle.split(/\s+/);
  const hasWords = (text: string): boolean => words.every((word) => text.includes(word));
  const ranked: { readonly node: OrgNode; readonly rank: number }[] = [];
  for (const node of nodes.values()) {
    const name = fold(node.name);
    if (name.startsWith(needle)) ranked.push({ node, rank: 0 });
    else if (hasWords(name)) ranked.push({ node, rank: 1 });
    else if (hasWords(fold(`${node.name} ${node.title} ${node.department}`))) ranked.push({ node, rank: 2 });
  }
  return ranked.sort((a, b) => a.rank - b.rank).map(({ node }) => toMatch(node, []));
}

/** One match per usable path; the first of an id wins. */
export function matchesOf(paths: readonly SearchPath[], fields?: FieldMap): SearchMatch[] {
  if (!Array.isArray(paths)) throw new TypeError('searchNodes must give an array of paths.');
  const matches = new Map<string, SearchMatch>();
  for (const path of paths as readonly SearchPath[]) {
    const node = Array.isArray(path) ? mapRow(path[path.length - 1], fields) : null;
    if (node && !matches.has(node.id)) matches.set(node.id, toMatch(node, path));
  }
  return [...matches.values()];
}

const MAX_CACHED = 100;

/** Answers of `searchNodes` by query, running requests included. A failed one is forgotten, so it can be retried. */
export class SearchCache {
  private readonly answers = new Map<string, Promise<readonly SearchPath[]>>();

  get(query: string, searchNodes: SearchNodes): Promise<readonly SearchPath[]> {
    const known = this.answers.get(query);
    if (known) return known;
    // In an async function, so that a synchronous throw is a rejection too.
    const answer = (async () => searchNodes(query))();
    this.answers.set(query, answer);
    answer.catch(() => {
      if (this.answers.get(query) === answer) this.answers.delete(query);
    });
    const [oldest] = this.answers.keys();
    if (this.answers.size > MAX_CACHED) this.answers.delete(oldest);
    return answer;
  }

  clear(): void {
    this.answers.clear();
  }
}
