import type { Orientation } from '../types';

/** The parts of a `KeyboardEvent` that the tree reads. */
export interface KeyPress {
  readonly key: string;
  readonly altKey?: boolean;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
}

/** A visible node of the tree. The list is in tree order: each manager before its reports. */
export interface TreeItem {
  readonly id: string;
  readonly level: number;
  readonly expandable: boolean;
  readonly expanded: boolean;
}

export type TreeAction = { readonly type: 'focus' | 'toggle'; readonly id: string };

/** Where a key leads from the item at `index`; `null` when there is nowhere to go. */
type Command = (items: readonly TreeItem[], index: number) => TreeAction | null;

const focus = (item: TreeItem | undefined): TreeAction | null => (item ? { type: 'focus', id: item.id } : null);
const toggle = ({ id }: TreeItem): TreeAction => ({ type: 'toggle', id });

/** The nearest item on the same level in the direction of `step`, without leaving the manager's team. */
const sibling =
  (step: 1 | -1): Command =>
  (items, index) => {
    const { level } = items[index]!;
    for (let at = index + step; items[at] && items[at]!.level >= level; at += step) {
      if (items[at]!.level === level) return focus(items[at]);
    }
    return null;
  };

/** Towards the reports: expands, then goes to the first of them. */
const forward: Command = (items, index) => {
  const item = items[index]!;
  if (item.expandable && !item.expanded) return toggle(item);
  const next = items[index + 1];
  return next && next.level > item.level ? focus(next) : null;
};

/** Towards the manager: collapses, then goes there. */
const back: Command = (items, index) => {
  const item = items[index]!;
  if (item.expanded) return toggle(item);
  return focus(
    items
      .slice(0, index)
      .reverse()
      .find(({ level }) => level < item.level),
  );
};

const ENDS = {
  Home: (items: readonly TreeItem[]) => focus(items[0]),
  End: (items: readonly TreeItem[]) => focus(items[items.length - 1]),
};

/** The arrows follow the direction in which the chart is drawn. */
const COMMANDS: Readonly<Record<Orientation, ReadonlyMap<string, Command>>> = {
  vertical: new Map(
    Object.entries({ ...ENDS, ArrowDown: forward, ArrowUp: back, ArrowLeft: sibling(-1), ArrowRight: sibling(1) }),
  ),
  horizontal: new Map(
    Object.entries({ ...ENDS, ArrowRight: forward, ArrowLeft: back, ArrowUp: sibling(-1), ArrowDown: sibling(1) }),
  ),
};

/**
 * What a key pressed on the node `id` does. `used` says that the key belongs to the tree, so that its
 * default action, such as scrolling, must not happen. Enter and Space are left to the button.
 */
export function treeKey(
  { key, altKey, ctrlKey, metaKey }: KeyPress,
  items: readonly TreeItem[],
  id: string,
  orientation: Orientation,
): { readonly used: boolean; readonly action: TreeAction | null } {
  const command = altKey || ctrlKey || metaKey ? undefined : COMMANDS[orientation].get(key);
  const index = items.findIndex((item) => item.id === id);
  if (!command || index < 0) return { used: false, action: null };
  return { used: true, action: command(items, index) };
}
