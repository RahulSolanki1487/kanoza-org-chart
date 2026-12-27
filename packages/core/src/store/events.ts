import type { DataError, OrgNode } from '../types';

export interface NodeClickEvent {
  readonly id: string;
  readonly person: OrgNode;
}

/** Nodes that were expanded or collapsed by one action. */
export interface ExpandChangeEvent {
  readonly ids: readonly string[];
  readonly expanded: boolean;
}

/** Event payloads by name. */
export interface ChartEvents {
  readonly nodeClick: NodeClickEvent;
  readonly expandChange: ExpandChangeEvent;
  readonly dataError: DataError;
}

type Listener<T> = (payload: T) => void;

/**
 * Typed events. A `kept` event that nobody listens to waits for its first listener, which gets it
 * while subscribing. Each event is delivered once, so subscribing again does not repeat it.
 */
export class EventHub<E extends object> {
  private readonly listeners = new Map<keyof E, Set<Listener<never>>>();
  private readonly waiting = new Map<keyof E, unknown[]>();

  constructor(private readonly kept: readonly (keyof E)[] = []) {}

  on<K extends keyof E>(name: K, listener: Listener<E[K]>): () => void {
    const entry: Listener<E[K]> = (payload) => listener(payload);
    const entries = this.listeners.get(name) ?? new Set();
    this.listeners.set(name, entries.add(entry));

    const waiting = (this.waiting.get(name) ?? []) as E[K][];
    this.waiting.delete(name);
    for (const payload of waiting) entry(payload);
    return () => {
      entries.delete(entry);
    };
  }

  emit<K extends keyof E>(name: K, payload: E[K]): void {
    const entries = [...(this.listeners.get(name) ?? [])] as Listener<E[K]>[];
    if (entries.length > 0) for (const entry of entries) entry(payload);
    else if (this.kept.includes(name)) this.waiting.set(name, [...(this.waiting.get(name) ?? []), payload]);
  }

  /** Drops waiting events that no longer apply. */
  discardWaiting(name: keyof E): void {
    this.waiting.delete(name);
  }

  clearListeners(): void {
    this.listeners.clear();
  }
}
