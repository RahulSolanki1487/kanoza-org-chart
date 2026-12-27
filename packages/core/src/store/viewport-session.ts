import { Viewport } from '../viewport';
import type { Transform, ViewportBinding, ViewportOptions } from '../viewport';

export type BindingFactory = (element: HTMLElement) => ViewportBinding;

/** A view to keep, such as "the whole chart". It is applied again when the layout moves. */
export type HeldView = (viewport: Viewport) => void;

/**
 * The viewport while an element is attached. A held view set earlier is applied on attaching, and
 * lasts until `release` or until the user pans or zooms.
 */
export class ViewportSession {
  private attached: { readonly element: HTMLElement; readonly viewport: Viewport } | null = null;
  private held: HeldView | null = null;
  private applying = false;

  constructor(
    private readonly createBinding: BindingFactory,
    private readonly options: ViewportOptions,
    private readonly onMove: (transform: Transform) => void,
  ) {}

  get element(): HTMLElement | null {
    return this.attached?.element ?? null;
  }

  /** @param transform Where to start when no view is held. */
  attach(element: HTMLElement, transform: Transform): void {
    if (this.attached?.element === element) return;
    this.detach();
    const binding = this.createBinding(element);
    const viewport = new Viewport(binding, this.options);
    viewport.subscribe((next) => {
      if (!this.applying) this.held = null;
      this.onMove(next);
    });
    this.attached = { element, viewport };
    // A new binding does not know the earlier position. This also covers a container that is still hidden.
    this.apply(() => binding.apply(transform));
    this.refresh();
  }

  detach(): void {
    this.attached?.viewport.destroy();
    this.attached = null;
  }

  hold(view: HeldView): void {
    this.held = view;
    this.refresh();
  }

  release(): void {
    this.held = null;
  }

  /** Applies the held view to the current layout. */
  refresh(): void {
    const { held, attached } = this;
    if (held && attached) this.apply(() => held(attached.viewport));
  }

  zoomIn(): void {
    this.attached?.viewport.zoomIn();
  }

  zoomOut(): void {
    this.attached?.viewport.zoomOut();
  }

  private apply(move: () => void): void {
    this.applying = true;
    try {
      move();
    } finally {
      this.applying = false;
    }
  }
}
