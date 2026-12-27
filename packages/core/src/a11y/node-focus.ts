/** The keyboard focus of the cards, found by their `data-node-id` inside `root`. */
export interface NodeFocus {
  /** Gives the card the focus, without scrolling. */
  focus(root: HTMLElement, id: string): void;
  /** Whether the card got its focus from the keyboard, so that the chart may move it into view. */
  isFromKeyboard(root: HTMLElement, id: string): boolean;
}

const cardOf = (root: HTMLElement, id: string): HTMLElement | undefined =>
  Array.from(root.querySelectorAll<HTMLElement>('[data-node-id]')).find((card) => card.dataset.nodeId === id);

export const domNodeFocus: NodeFocus = {
  focus: (root, id) => cardOf(root, id)?.focus({ preventScroll: true }),
  isFromKeyboard: (root, id) => cardOf(root, id)?.matches(':focus-visible') ?? false,
};
