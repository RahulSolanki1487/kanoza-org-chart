// Packages that compile the core from source do not include its ambient types by themselves.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./d3-flextree.d.ts" />
import * as d3Flextree from 'd3-flextree';
import type { FlowRect, FlowSize } from './flow';
import type { LayoutSpacing } from './spacing';

// The package is UMD to Node, which puts it under `default`, and an ES module to bundlers.
const { flextree } = (Reflect.get(d3Flextree, 'default') as typeof d3Flextree | undefined) ?? d3Flextree;

export interface Box extends FlowRect {
  readonly id: string;
}

/**
 * Nodes that move as one unit in the tidy tree. Boxes are relative to the middle of the block's
 * cross axis and to the start of its main axis.
 */
export interface Block extends FlowSize {
  readonly boxes: readonly Box[];
  readonly children: readonly Block[];
}

/** Placed blocks. The first block is centred on `cross` 0 if it is the only root. */
export interface Placement {
  readonly boxes: readonly Box[];
  readonly crossStart: number;
  readonly crossEnd: number;
  readonly mainSize: number;
}

export function moveBox(box: Box, cross: number, main: number): Box {
  return { ...box, cross: box.cross + cross, main: box.main + main };
}

/** Lays out the blocks as a tidy forest that starts at `main` 0. */
export function placeBlocks(roots: readonly Block[], spacing: LayoutSpacing): Placement {
  // An empty block above the roots makes one tree of them.
  const forest: Block = { crossSize: 0, mainSize: 0, boxes: [], children: roots };
  const layout = flextree<Block>({
    children: (block) => block.children,
    // The gap is part of every block, so that row connectors never cross a neighbour's box.
    nodeSize: ({ data }) => [data.crossSize, data === forest ? 0 : data.mainSize + spacing.level],
    spacing: (a, b) => (a.parent === b.parent && a.parent?.data !== forest ? spacing.sibling : spacing.subtree),
  });

  const boxes: Box[] = [];
  let crossStart = Infinity;
  let crossEnd = -Infinity;
  let mainSize = 0;
  layout(layout.hierarchy(forest)).eachBefore(({ data, x, y }) => {
    if (data === forest) return;
    for (const box of data.boxes) boxes.push(moveBox(box, x, y));
    crossStart = Math.min(crossStart, x - data.crossSize / 2);
    crossEnd = Math.max(crossEnd, x + data.crossSize / 2);
    mainSize = Math.max(mainSize, y + data.mainSize);
  });
  return { boxes, crossStart, crossEnd, mainSize };
}
