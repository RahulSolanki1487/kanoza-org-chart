import type { DataSource, DataTarget } from '../store';
import type { OrgRow } from '../types';

export interface LazyLoaderLimits {
  /** Requests one `loadAll` may make. Default 100. */
  readonly maxRequests: number;
  /** Requests one `loadAll` keeps running at a time. Default 6. */
  readonly concurrency: number;
}

const DEFAULT_LIMITS: LazyLoaderLimits = { maxRequests: 100, concurrency: 6 };

interface Load {
  readonly done: Promise<void>;
  /** Whether to show the children when they arrive. */
  expand: boolean;
}

/** One `loadAll` call. */
interface Sweep {
  readonly tried: Set<string>;
  running: number;
}

/** Loads children with the `loadChildren` option, one request at a time per node. */
class LazyLoader implements DataSource {
  private loads = new Map<string, Load>();
  private sweep: Sweep | null = null;

  constructor(
    private readonly target: DataTarget,
    private readonly limits: LazyLoaderLimits,
  ) {}

  loadChildren(id: string): void {
    void this.load(id);
  }

  loadAll(): void {
    this.sweep = { tried: new Set(), running: 0 };
    this.advance(this.sweep);
  }

  stopLoadAll(): void {
    this.sweep = null;
    for (const load of this.loads.values()) load.expand = false;
  }

  cancel(): void {
    this.sweep = null;
    // Running requests find that they are no longer in the current map.
    this.loads = new Map();
  }

  private load(id: string): Promise<void> {
    const running = this.loads.get(id);
    if (running) {
      running.expand = true;
      return running.done;
    }
    this.target.setLoadStatus(id, 'loading');
    const load: Load = { done: this.request(id).then((rows) => this.finish(id, load, rows)), expand: true };
    this.loads.set(id, load);
    return load.done;
  }

  /** The rows, or `null` when the request failed. */
  private async request(id: string): Promise<readonly OrgRow[] | null> {
    try {
      const rows = await this.target.getOptions().loadChildren?.(id);
      return Array.isArray(rows) ? rows : null;
    } catch {
      return null;
    }
  }

  private finish(id: string, load: Load, rows: readonly OrgRow[] | null): void {
    if (this.loads.get(id) !== load) return;
    this.loads.delete(id);
    if (rows) this.target.addChildren(id, rows, load.expand);
    else this.target.setLoadStatus(id, 'failed');
  }

  /** Starts as many requests as the limits allow; each one that ends calls this again. */
  private advance(sweep: Sweep): void {
    if (this.sweep !== sweep) return;
    for (const id of this.target.getUnloadedIds()) {
      if (sweep.running >= this.limits.concurrency || sweep.tried.size >= this.limits.maxRequests) return;
      if (sweep.tried.has(id)) continue;
      sweep.tried.add(id);
      sweep.running++;
      void this.load(id).then(() => {
        sweep.running--;
        this.advance(sweep);
      });
    }
  }
}

export const createLazyLoader = (target: DataTarget, limits: Partial<LazyLoaderLimits> = {}): DataSource =>
  new LazyLoader(target, { ...DEFAULT_LIMITS, ...limits });
