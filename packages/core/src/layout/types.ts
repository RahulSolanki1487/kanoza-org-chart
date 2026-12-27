import type { Orientation, OrgTree } from '../types';
import type { Rect, Size } from '../viewport/math';

/** Card size until a node has been measured. */
export const DEFAULT_NODE_SIZE: Readonly<Size> = Object.freeze({ width: 200, height: 84 });

export interface LayoutInput {
  readonly tree: OrgTree;
  /** Nodes whose children, assistants included, are shown. Unknown ids and leaves are allowed. */
  readonly expandedIds: ReadonlySet<string>;
  /** Measured sizes by id. A node without one gets `DEFAULT_NODE_SIZE`. */
  readonly sizes?: ReadonlyMap<string, Readonly<Size>>;
  /** Default `'vertical'`. */
  readonly orientation?: Orientation;
  /** Stacks reports along the growth direction when none of them has visible children. Default `false`. */
  readonly compact?: boolean;
}

/** A visible node's box in chart coordinates. */
export interface PositionedNode extends Readonly<Rect> {
  readonly id: string;
}

export type ConnectorKind = 'solid' | 'dashed';

export interface Connector {
  /** Unique in a layout and stable between layouts. */
  readonly id: string;
  /** `solid` for the reporting line, `dashed` for a dotted-line manager. */
  readonly kind: ConnectorKind;
  /** The manager. */
  readonly fromId: string;
  readonly toId: string;
  /** SVG path data in chart coordinates. */
  readonly path: string;
}

export interface LayoutResult {
  /** Visible nodes only, each manager followed by its assistants and then its reports. */
  readonly nodes: readonly PositionedNode[];
  /**
   * The box around all nodes and connectors. It does not start at 0,0: coordinates can be
   * negative, so an SVG layer needs `overflow: visible` or a matching offset.
   */
  readonly bounds: Readonly<Rect>;
  readonly connectors: readonly Connector[];
}

/** Computes positions from the input alone: equal input gives equal output, and boxes never overlap. */
export interface LayoutEngine {
  layout(input: LayoutInput): LayoutResult;
}
