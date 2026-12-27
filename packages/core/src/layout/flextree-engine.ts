import type { Point, Rect } from '../viewport/math';
import { buildBlocks } from './build-blocks';
import type { Link } from './build-blocks';
import { AXES } from './flow';
import { placeBlocks } from './place-blocks';
import type { Box } from './place-blocks';
import { routeDotted } from './routes';
import { LAYOUT_SPACING } from './spacing';
import type { LayoutSpacing } from './spacing';
import { DEFAULT_NODE_SIZE } from './types';
import type { Connector, ConnectorKind, LayoutEngine, LayoutInput, LayoutResult, PositionedNode } from './types';

const round = (value: number): number => Math.round(value * 100) / 100;
const pair = ({ x, y }: Point): string => `${round(x)},${round(y)}`;

/** Path data by connector kind: right-angled lines, or one cubic curve. */
const DRAW: Readonly<Record<ConnectorKind, (points: readonly Point[]) => string>> = {
  solid: (points) => {
    const pairs = points.map(pair);
    return `M${pairs.filter((text, index) => text !== pairs[index - 1]).join('L')}`;
  },
  dashed: ([start, ...rest]) => `M${pair(start)}C${rest.map(pair).join(' ')}`,
};

/** Lines to dotted-line managers that are visible and are not already the solid-line manager. */
function dottedLinks(boxes: ReadonlyMap<string, Box>, { nodes, parentOf }: LayoutInput['tree']): Link[] {
  const links: Link[] = [];
  for (const toId of boxes.keys()) {
    for (const fromId of nodes.get(toId)?.dottedParentIds ?? []) {
      if (!boxes.has(fromId) || parentOf.get(toId) === fromId) continue;
      links.push({ fromId, toId, rowId: toId, route: routeDotted });
    }
  }
  return links;
}

function boundsOf(nodes: readonly Rect[], points: readonly Point[]): Rect {
  if (nodes.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  const include = (x: number, y: number): void => {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  };
  for (const { x, y, width, height } of nodes) {
    include(x, y);
    include(x + width, y + height);
  }
  for (const { x, y } of points) include(x, y);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** A layout engine on d3-flextree, which gives every node its own size. */
export function createFlextreeLayoutEngine(options: Partial<LayoutSpacing> = {}): LayoutEngine {
  const spacing: LayoutSpacing = { ...LAYOUT_SPACING, ...options };

  return {
    layout({ tree, expandedIds, sizes, orientation = 'vertical', compact = false }: LayoutInput): LayoutResult {
      const axes = AXES[orientation];
      const { blocks, links } = buildBlocks({
        tree,
        expandedIds,
        compact,
        spacing,
        sizeOf: (id) => axes.toFlowSize(sizes?.get(id) ?? DEFAULT_NODE_SIZE),
      });
      const boxes = new Map(placeBlocks(blocks, spacing).boxes.map((box) => [box.id, box]));
      const nodes = [...boxes.values()].map((box): PositionedNode => ({ id: box.id, ...axes.toRect(box) }));

      const linePoints: Point[] = [];
      const connect =
        (kind: ConnectorKind) =>
        ({ fromId, toId, rowId, route }: Link): Connector[] => {
          const [from, to, row] = [boxes.get(fromId), boxes.get(toId), boxes.get(rowId)];
          if (!from || !to || !row) return [];
          const points = route(from, to, row.main, spacing).map(axes.toPoint);
          linePoints.push(...points);
          return [{ id: JSON.stringify([kind, fromId, toId]), kind, fromId, toId, path: DRAW[kind](points) }];
        };
      const connectors = [
        ...links.flatMap(connect('solid')),
        ...dottedLinks(boxes, tree).flatMap(connect('dashed')),
      ];
      return { nodes, bounds: boundsOf(nodes, linePoints), connectors };
    },
  };
}
