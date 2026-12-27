import type { FlowPoint, FlowRect } from './flow';
import type { LayoutSpacing } from './spacing';

/**
 * Finds the points of a line between two placed boxes.
 * @param rowStart `main` of the first box in the group of siblings that `to` belongs to.
 */
export type Route = (from: FlowRect, to: FlowRect, rowStart: number, spacing: LayoutSpacing) => FlowPoint[];

const crossAt = (rect: FlowRect, fraction: number): number => rect.cross + rect.crossSize * fraction;
const mainMiddle = (rect: FlowRect): number => rect.main + rect.mainSize / 2;
const mainEnd = (rect: FlowRect): number => rect.main + rect.mainSize;

/** Out of the manager's end, along the gap above the row, into the report's start. */
export const routeReport: Route = (from, to, rowStart, spacing) => {
  const bus = rowStart - spacing.level / 2;
  return [
    { cross: crossAt(from, 0.5), main: mainEnd(from) },
    { cross: crossAt(from, 0.5), main: bus },
    { cross: crossAt(to, 0.5), main: bus },
    { cross: crossAt(to, 0.5), main: to.main },
  ];
};

/** As for a row, then along the stack and into the report's side. */
export const routeStacked: Route = (from, to, rowStart, spacing) => {
  const bus = rowStart - spacing.level / 2;
  const rail = to.cross - spacing.stackIndent;
  return [
    { cross: crossAt(from, 0.5), main: mainEnd(from) },
    { cross: crossAt(from, 0.5), main: bus },
    { cross: rail, main: bus },
    { cross: rail, main: mainMiddle(to) },
    { cross: to.cross, main: mainMiddle(to) },
  ];
};

/** Out of the manager's side into the facing side of the assistant. */
export const routeAssistant: Route = (from, to, _rowStart, spacing) => {
  const after = crossAt(to, 0.5) > crossAt(from, 0.5);
  const start = crossAt(from, after ? 1 : 0);
  const rail = start + (spacing.assistant / 2) * (after ? 1 : -1);
  return [
    { cross: start, main: mainMiddle(from) },
    { cross: rail, main: mainMiddle(from) },
    { cross: rail, main: mainMiddle(to) },
    { cross: crossAt(to, after ? 0 : 1), main: mainMiddle(to) },
  ];
};

/**
 * Control points of a curve to a dotted-line report. It leaves and enters off-centre, away from
 * the solid lines. If the report is not further along than the manager, it loops past both ends.
 */
export const routeDotted: Route = (from, to, _rowStart, spacing) => {
  const startCross = crossAt(from, 0.75);
  const endCross = crossAt(to, 0.75);
  const start = mainEnd(from);
  const ahead = to.main >= start;
  const end = ahead ? to.main : mainEnd(to);
  const bend = ahead ? (start + end) / 2 : Math.max(start, end) + spacing.level;
  return [
    { cross: startCross, main: start },
    { cross: startCross, main: bend },
    { cross: endCross, main: bend },
    { cross: endCross, main: end },
  ];
};
