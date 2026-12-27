import { Injectable, signal } from '@angular/core';
import type { DataError, ExpandChangeEvent, NodeClickEvent } from 'kanoza-orgchart-angular';

/** What the chart's three outputs sent, newest first. */
@Injectable({ providedIn: 'root' })
export class EventLog {
  private readonly lines = signal<readonly { id: number; text: string }[]>([]);
  private count = 0;

  readonly entries = this.lines.asReadonly();

  nodeClick({ id, person }: NodeClickEvent): void {
    this.add(`nodeClick ${id} (${person.name})`);
  }

  expandChange({ ids, expanded }: ExpandChangeEvent): void {
    this.add(`expandChange ${expanded ? 'expanded' : 'collapsed'}: ${ids.join(', ')}`);
  }

  dataError({ type, ids }: DataError): void {
    this.add(`dataError ${type}: ${ids.join(', ')}`);
  }

  add(text: string): void {
    this.lines.update((lines) => [{ id: ++this.count, text }, ...lines].slice(0, 100));
  }

  clear(): void {
    this.lines.set([]);
  }
}
