/** Holds one immutable state object. */
export class Store<S extends object> {
  private readonly listeners = new Set<() => void>();

  constructor(private state: S) {}

  getState(): S {
    return this.state;
  }

  /** Replaces the given keys. Listeners are not called when every value is the one already held. */
  update(patch: Partial<S>): void {
    const keys = Object.keys(patch) as (keyof S)[];
    if (keys.every((key) => patch[key] === this.state[key])) return;
    this.state = { ...this.state, ...patch };
    for (const listener of [...this.listeners]) listener();
  }

  subscribe(listener: () => void): () => void {
    // Wrapped, so that a function subscribed twice is removed once per unsubscribe.
    const entry = (): void => listener();
    this.listeners.add(entry);
    return () => {
      this.listeners.delete(entry);
    };
  }

  clearListeners(): void {
    this.listeners.clear();
  }
}
