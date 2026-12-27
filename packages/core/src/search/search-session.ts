import type { Scheduler, SearchTarget } from '../store';
import { SearchCache, matchesOf, searchTree } from './providers';
import type { SearchMatch, SearchProvider } from './providers';

/** More results than anybody reads would only slow the list down. */
const MAX_RESULTS = 50;

/** The search box: runs the newest query after a pause in typing, and shows the chosen match in the chart. */
export class SearchSession {
  private readonly cache = new SearchCache();
  private matches: readonly SearchMatch[] = [];
  /** Changes with every query, so that a late answer is recognised. */
  private run = 0;
  private cancelTask: () => void = () => {};

  constructor(
    private readonly target: SearchTarget,
    private readonly debounce: Scheduler,
  ) {}

  /** Also retries, when called with the same query. */
  setQuery(query: string): void {
    this.stop();
    const needle = query.trim();
    this.matches = [];
    const isEmpty = needle === '';
    this.target.setSearch({ query, results: [], activeIndex: -1, open: !isEmpty, busy: !isEmpty, error: false });
    this.target.setMatches([]);
    if (isEmpty) return;
    const { run } = this;
    this.cancelTask = this.debounce(() => void this.search(needle, run));
  }

  /** Moves through the results and around the ends. On a closed list it opens the list instead. */
  moveActive(step: number): void {
    const { open, query, activeIndex } = this.target.getSearch();
    const count = this.matches.length;
    if (!open && count > 0) {
      this.target.setSearch({ open: true });
      this.target.setMatches(this.matches.map(({ id }) => id));
    } else if (!open) {
      if (query.trim() !== '') this.setQuery(query);
    } else if (count > 0) {
      this.target.setSearch({ activeIndex: (((activeIndex + step) % count) + count) % count });
    }
  }

  /** Shows a result in the chart and closes the list; the active one when no id is given. */
  choose(id?: string): void {
    const { open, activeIndex } = this.target.getSearch();
    if (!open) return;
    const index = id === undefined ? activeIndex : this.matches.findIndex((match) => match.id === id);
    const match = this.matches[index];
    if (!match) return;
    this.target.setSearch({ open: false, activeIndex: index });
    this.target.addPath(match.path);
    this.target.setMatches([match.id]);
    this.target.reveal(match.id);
  }

  /** Closes the list and keeps the query. The highlight of a chosen result stays, as the list is closed by then. */
  close(): void {
    if (!this.target.getSearch().open) return;
    this.stop();
    this.target.setSearch({ open: false, busy: false, error: false });
    this.target.setMatches([]);
  }

  /** The data was replaced, so earlier answers no longer count. An open list searches again. */
  refresh(): void {
    this.cache.clear();
    const { open, query } = this.target.getSearch();
    if (open) this.setQuery(query);
    else if (this.matches.length > 0) {
      this.matches = [];
      this.target.setSearch({ results: [], activeIndex: -1 });
    }
  }

  /** Empties the box and drops pending work. */
  reset(): void {
    this.cache.clear();
    if (this.target.getSearch().query !== '') this.setQuery('');
  }

  private stop(): void {
    this.cancelTask();
    this.run++;
  }

  private provider(): SearchProvider {
    const { searchNodes, fields } = this.target.getOptions();
    if (!searchNodes) return async (query) => searchTree(this.target.getTree(), query);
    return async (query) => matchesOf(await this.cache.get(query, searchNodes), fields);
  }

  private async search(needle: string, run: number): Promise<void> {
    const found = await this.provider()(needle).catch(() => null);
    if (run !== this.run) return;
    this.matches = (found ?? []).slice(0, MAX_RESULTS);
    this.target.setSearch({
      results: this.matches.map(({ id, label, subtitle }) => ({ id, label, subtitle })),
      activeIndex: this.matches.length > 0 ? 0 : -1,
      busy: false,
      error: found === null,
    });
    this.target.setMatches(this.matches.map(({ id }) => id));
  }
}
