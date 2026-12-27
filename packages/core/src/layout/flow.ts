import type { Orientation } from '../types';
import type { Point, Rect, Size } from '../viewport/math';

/** Orientation-free coordinates: `main` runs from manager to report, `cross` along a row of siblings. */
export interface FlowPoint {
  readonly cross: number;
  readonly main: number;
}

export interface FlowSize {
  readonly crossSize: number;
  readonly mainSize: number;
}

/** `cross` and `main` are the start edges. */
export interface FlowRect extends FlowPoint, FlowSize {}

/** Converts between chart and flow coordinates. */
export interface Axes {
  toFlowSize(size: Readonly<Size>): FlowSize;
  toRect(rect: FlowRect): Rect;
  toPoint(point: FlowPoint): Point;
}

export const AXES: Readonly<Record<Orientation, Axes>> = {
  vertical: {
    toFlowSize: ({ width, height }) => ({ crossSize: width, mainSize: height }),
    toRect: (r) => ({ x: r.cross, y: r.main, width: r.crossSize, height: r.mainSize }),
    toPoint: (p) => ({ x: p.cross, y: p.main }),
  },
  horizontal: {
    toFlowSize: ({ width, height }) => ({ crossSize: height, mainSize: width }),
    toRect: (r) => ({ x: r.main, y: r.cross, width: r.mainSize, height: r.crossSize }),
    toPoint: (p) => ({ x: p.main, y: p.cross }),
  },
};
