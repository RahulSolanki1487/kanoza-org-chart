import { DEFAULT_NODE_SIZE } from '../layout';
import type { Size } from '../viewport';

/** Runs `task` once, later. Returns a function that cancels it. */
export type Scheduler = (task: () => void) => () => void;

/** Before the next paint in a browser, else on a timer. Looks for the browser when called, not on import. */
export const scheduleFrame: Scheduler = (task) => {
  if (typeof requestAnimationFrame === 'function') {
    const frame = requestAnimationFrame(() => task());
    return () => cancelAnimationFrame(frame);
  }
  const timer = setTimeout(task, 0);
  return () => clearTimeout(timer);
};

export type Sizes = ReadonlyMap<string, Readonly<Size>>;

/** Collects size reports and hands them over once per scheduled run. The last report of a node wins. */
export class SizeBatch {
  private pending = new Map<string, Readonly<Size>>();
  private scheduled = false;
  private cancelTask: () => void = () => {};

  constructor(
    private readonly schedule: Scheduler,
    private readonly apply: (reports: Sizes) => void,
  ) {}

  report(id: string, size: Readonly<Size>): void {
    this.pending.set(id, size);
    if (this.scheduled) return;
    this.scheduled = true;
    this.cancelTask = this.schedule(() => this.flush());
  }

  cancel(): void {
    this.cancelTask();
    this.scheduled = false;
    this.pending.clear();
  }

  private flush(): void {
    const reports = this.pending;
    this.pending = new Map();
    this.scheduled = false;
    this.apply(reports);
  }
}

/** Browsers can report the same card a fraction of a pixel apart; reacting to that could go on forever. */
const TOLERANCE = 0.5;

const differs = (a: Readonly<Size>, b: Readonly<Size>): boolean =>
  Math.abs(a.width - b.width) >= TOLERANCE || Math.abs(a.height - b.height) >= TOLERANCE;

/** Adds the reports that change the layout. Returns `current` itself when none does. */
export function mergeSizes(current: Sizes, reports: Sizes, isKnown: (id: string) => boolean): Sizes {
  const changed = [...reports].filter(
    ([id, size]) =>
      // A hidden card measures 0, which says nothing about its size when shown.
      size.width > 0 && size.height > 0 && isKnown(id) && differs(size, current.get(id) ?? DEFAULT_NODE_SIZE),
  );
  return changed.length > 0 ? new Map([...current, ...changed]) : current;
}
