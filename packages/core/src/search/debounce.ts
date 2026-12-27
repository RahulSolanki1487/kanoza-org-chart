import type { Scheduler } from '../store';

/** A scheduler that runs a task `ms` milliseconds later. */
export const scheduleAfter =
  (ms: number): Scheduler =>
  (task) => {
    const timer = setTimeout(task, ms);
    return () => clearTimeout(timer);
  };
