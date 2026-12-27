export interface LayoutSpacing {
  /** Between a manager and the row of reports. */
  readonly level: number;
  /** Between reports of the same manager. */
  readonly sibling: number;
  /** Between nodes of different managers. */
  readonly subtree: number;
  /** Between a manager and the assistants beside it. */
  readonly assistant: number;
  /** Room for the connector next to stacked reports. */
  readonly stackIndent: number;
}

export const LAYOUT_SPACING: LayoutSpacing = Object.freeze({
  level: 48,
  sibling: 20,
  subtree: 40,
  assistant: 32,
  stackIndent: 20,
});
