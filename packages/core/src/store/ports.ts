import type { OrgChartOptions, OrgRow } from '../types';
import type { ChartSnapshot } from './snapshot';

/** What a data source may do to the chart. */
export interface DataTarget {
  /** The current options, with `loadChildren` and `searchNodes`. */
  getOptions(): OrgChartOptions;
  /** Adds rows to the tree and reports their problems. Rows without a parent id go under `parentId`. */
  addRows(rows: readonly OrgRow[], parentId?: string): void;
  setLoading(id: string, loading: boolean): void;
  setMatches(ids: readonly string[]): void;
  /** Expands managers whose children are loaded; others are ignored. */
  expand(ids: readonly string[]): void;
  focusNode(id: string): void;
}

/** Fetches rows that are not in `data`. It gets a `DataTarget` when created and reports through it. */
export interface DataSource {
  /** Called on every request to expand a node with unloaded children, also while a load is running. */
  loadChildren(id: string): void;
  /** The data was replaced or the chart destroyed: results still under way must not reach the target. */
  cancel(): void;
}

export type DataSourceFactory = (target: DataTarget) => DataSource;

export type ExportFormat = 'png' | 'pdf';

export interface ExportRequest {
  readonly format: ExportFormat;
  readonly snapshot: ChartSnapshot;
  /** The attached viewport element. */
  readonly element: HTMLElement | null;
}

export type ChartExporter = (request: ExportRequest) => Promise<void>;
