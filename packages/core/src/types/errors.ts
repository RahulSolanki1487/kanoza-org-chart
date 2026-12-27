export type DataErrorType = 'orphan' | 'duplicate' | 'cycle';

/** A problem in the rows that the chart worked around. This is the payload of the `dataError` event. */
export interface DataError {
  readonly type: DataErrorType;
  /**
   * - `orphan`: every node whose parent is unknown; they are shown as roots.
   * - `duplicate`: every id that occurs more than once; the first row wins.
   * - `cycle`: the members of one cycle, starting at the node that became a root
   *   and following the parent links.
   */
  readonly ids: readonly string[];
}
