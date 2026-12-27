/** One input row. Typed as `object` so that callers can pass rows typed with their own interfaces. */
export type OrgRow = object;

export type NodeType = 'person' | 'vacant' | 'assistant';

/** The text values of a person that have a standard meaning in the chart. */
export type TextFieldKey =
  | 'name'
  | 'title'
  | 'department'
  | 'photo'
  | 'employeeId'
  | 'email'
  | 'phone'
  | 'location'
  | 'joiningDate';

export type FieldKey = 'id' | 'parentId' | 'dottedParentIds' | 'type' | 'childCount' | TextFieldKey;

/** Maps a chart field to the property name in the caller's rows. An omitted key uses the field's own name. */
export type FieldMap = Readonly<Partial<Record<FieldKey, string>>>;

/** A row after field mapping. Text fields are `''` when the row has no value. */
export interface OrgNode extends Readonly<Record<TextFieldKey, string>> {
  readonly id: string;
  /**
   * The parent id as the data states it. It may be unknown or part of a cycle, so
   * use `OrgTree.parentOf` to walk the chart.
   */
  readonly declaredParentId: string | null;
  /** Distinct ids, never the node's own. They may name nodes that are not in the tree (yet). */
  readonly dottedParentIds: readonly string[];
  readonly type: NodeType;
  /** Number of children the data claims, for lazy loading; `null` when not given. */
  readonly childCount: number | null;
  /** The caller's original row, for configured detail fields. */
  readonly row: Readonly<Record<string, unknown>>;
}

/** An immutable, acyclic forest. Every node is reachable from exactly one root. */
export interface OrgTree {
  /** All nodes by id, in data order. */
  readonly nodes: ReadonlyMap<string, OrgNode>;
  /** Ids without a parent in the chart, orphans and broken cycles included, in data order. */
  readonly roots: readonly string[];
  /** The resolved parent of every node; `null` for a root. */
  readonly parentOf: ReadonlyMap<string, string | null>;
  /** Child ids in data order, assistants included. Nodes without loaded children have no entry. */
  readonly childrenOf: ReadonlyMap<string, readonly string[]>;
}
