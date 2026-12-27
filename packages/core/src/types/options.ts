import type { FieldMap, OrgRow } from './model';

export type FieldType = 'text' | 'email' | 'phone' | 'date';

/**
 * One line in the details view. `key` is a chart field (such as `email`, also `id` and `manager`) or
 * else a property name in the caller's row.
 */
export interface FieldDef {
  readonly key: string;
  readonly label: string;
  /** Default: the type of the standard field with this key, else `'text'`. */
  readonly type?: FieldType;
}

export type DetailMode = 'panel' | 'inline' | 'popover';
export type Orientation = 'vertical' | 'horizontal';

/** Loads the direct children of a node. Rows without a parent id belong to `parentId`. */
export type LoadChildren = (parentId: string) => Promise<readonly OrgRow[]>;

/** The rows from a root down to a match, the match last. */
export type SearchPath = readonly OrgRow[];

/** Searches nodes that may not be loaded yet, giving one path per match. */
export type SearchNodes = (query: string) => Promise<readonly SearchPath[]>;

export interface OrgChartOptions {
  readonly data: readonly OrgRow[];
  readonly fields?: FieldMap;
  readonly detailFields?: readonly FieldDef[];
  /** Default `'panel'`. */
  readonly detailMode?: DetailMode;
  /** Must be `true` for `detailTemplate` or a native template to be used. Default `false`. */
  readonly enableCustomDetails?: boolean;
  readonly detailTemplate?: string;
  /** Default `'vertical'`. */
  readonly orientation?: Orientation;
  readonly compact?: boolean;
  /** Number of levels shown at first. */
  readonly initialDepth?: number;
  readonly loadChildren?: LoadChildren;
  readonly searchNodes?: SearchNodes;
  /** Default `true`. */
  readonly toolbar?: boolean;
}
