import type { OrgChartOptions, OrgRow, OrgTree, SearchPath } from '../types';
import type { ChartSnapshot } from './snapshot';
import type { LoadStatus, SearchView } from './state';

/** What a data source may do to the chart. */
export interface DataTarget {
  /** The current options, with `loadChildren`. */
  getOptions(): OrgChartOptions;
  /** Nodes that claim more reports than are loaded, managers before their reports as they were added. */
  getUnloadedIds(): readonly string[];
  setLoadStatus(id: string, status: LoadStatus): void;
  /**
   * Adds the complete children of a node, reports their problems and marks the node as loaded. Rows
   * without a parent id go under `parentId`. With `expand`, a node that had no children is expanded;
   * one that had some keeps the state the user gave it.
   */
  addChildren(parentId: string, rows: readonly OrgRow[], expand: boolean): void;
}

/** Fetches rows that are not in `data`. It gets a `DataTarget` when created and reports through it. */
export interface DataSource {
  /** Called on every request to expand a node with unloaded children, also while a load is running. */
  loadChildren(id: string): void;
  /** Loads the unloaded children in the whole chart, level by level and up to a limit. */
  loadAll(): void;
  /** Ends `loadAll`. Children still under way are added without being expanded. */
  stopLoadAll(): void;
  /** The data was replaced or the chart destroyed: results still under way must not reach the target. */
  cancel(): void;
}

export type DataSourceFactory = (target: DataTarget) => DataSource;

/** What the search box may do to the chart. */
export interface SearchTarget {
  /** The current options, with `searchNodes`. */
  getOptions(): OrgChartOptions;
  getTree(): OrgTree;
  getSearch(): SearchView;
  setSearch(changes: Partial<SearchView>): void;
  /** Highlights these nodes; ids that are not in the chart do no harm. */
  setMatches(ids: readonly string[]): void;
  addPath(path: SearchPath): void;
  /** Expands the managers above a node, loads their other reports and centres it. */
  reveal(id: string): void;
}

export type ExportFormat = 'png' | 'pdf';

export interface ExportRequest {
  readonly format: ExportFormat;
  /** The current view, which may change while the export waits for it to be drawn. */
  readonly getSnapshot: () => ChartSnapshot;
  /** The attached viewport element. */
  readonly element: HTMLElement | null;
}

export type ChartExporter = (request: ExportRequest) => Promise<void>;
