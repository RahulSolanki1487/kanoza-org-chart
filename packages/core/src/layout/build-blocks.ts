import type { NodeType, OrgTree } from '../types';
import type { FlowSize } from './flow';
import { moveBox, placeBlocks } from './place-blocks';
import type { Block, Box } from './place-blocks';
import { routeAssistant, routeReport, routeStacked } from './routes';
import type { Route } from './routes';
import type { LayoutSpacing } from './spacing';

/** A reporting line between two visible nodes. */
export interface Link {
  readonly fromId: string;
  readonly toId: string;
  /** The first node of the group of siblings that `toId` belongs to. */
  readonly rowId: string;
  readonly route: Route;
}

export interface BlockContext {
  readonly tree: OrgTree;
  readonly expandedIds: ReadonlySet<string>;
  readonly compact: boolean;
  readonly spacing: LayoutSpacing;
  sizeOf(id: string): FlowSize;
}

export interface BlockForest {
  readonly blocks: readonly Block[];
  readonly links: readonly Link[];
}

type Role = 'assistant' | 'report';

const ROLE_OF: Readonly<Record<NodeType, Role>> = { person: 'report', vacant: 'report', assistant: 'assistant' };

/** Groups the visible nodes into blocks: a manager with its assistants, or a stack of reports. */
export function buildBlocks(context: BlockContext): BlockForest {
  const { tree, expandedIds, compact, spacing, sizeOf } = context;
  const links: Link[] = [];

  const visibleChildren = (id: string): readonly string[] =>
    expandedIds.has(id) ? (tree.childrenOf.get(id) ?? []) : [];

  const link = (fromId: string, toIds: readonly string[], route: Route): void => {
    for (const toId of toIds) links.push({ fromId, toId, rowId: toIds[0], route });
  };

  const buildManager = (id: string): Block => {
    const byRole: Record<Role, string[]> = { assistant: [], report: [] };
    for (const childId of visibleChildren(id)) {
      byRole[ROLE_OF[tree.nodes.get(childId)?.type ?? 'person']].push(childId);
    }
    const { assistant, report } = byRole;
    link(id, assistant, routeAssistant);
    const block = placeBeside(id, assistant);

    const stacked = compact && report.length > 1 && report.every((child) => visibleChildren(child).length === 0);
    link(id, report, stacked ? routeStacked : routeReport);
    return { ...block, children: stacked ? [buildStack(report)] : report.map(buildManager) };
  };

  /** The manager in the middle of two columns of assistants, which are filled in turn, the right or lower one first. */
  const placeBeside = (id: string, assistantIds: readonly string[]): Omit<Block, 'children'> => {
    const size = sizeOf(id);
    const edge = size.crossSize / 2;
    const boxes: Box[] = [{ id, ...size, cross: -edge, main: 0 }];
    const columns = [
      { side: 1, main: 0 },
      { side: -1, main: 0 },
    ];
    let reach = edge;
    let mainSize = size.mainSize;

    assistantIds.forEach((assistantId, index) => {
      const column = columns[index % columns.length];
      // An assistant can have reports too, so it brings a whole tree.
      const group = placeBlocks([buildManager(assistantId)], spacing);
      const near = edge + spacing.assistant;
      const shift = column.side > 0 ? near - group.crossStart : -near - group.crossEnd;
      for (const box of group.boxes) boxes.push(moveBox(box, shift, column.main));
      reach = Math.max(reach, near + group.crossEnd - group.crossStart);
      mainSize = Math.max(mainSize, column.main + group.mainSize);
      column.main += group.mainSize + spacing.sibling;
    });
    // Equal room on both sides keeps the manager centred above its reports.
    return { boxes, crossSize: reach * 2, mainSize };
  };

  const buildStack = (ids: readonly string[]): Block => {
    const sizes = ids.map((id) => ({ id, ...sizeOf(id) }));
    const crossSize = spacing.stackIndent + Math.max(...sizes.map((size) => size.crossSize));
    let next = 0;
    const boxes = sizes.map((size) => {
      const main = next;
      next += size.mainSize + spacing.sibling;
      return { ...size, cross: spacing.stackIndent - crossSize / 2, main };
    });
    return { boxes, crossSize, mainSize: next - spacing.sibling, children: [] };
  };

  return { blocks: tree.roots.map(buildManager), links };
}
