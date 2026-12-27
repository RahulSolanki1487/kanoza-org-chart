/** The part of d3-flextree that the layout uses; the package has no types of its own. */
declare module 'd3-flextree' {
  export interface FlextreeNode<T> {
    readonly data: T;
    readonly parent: FlextreeNode<T> | null;
    /** Centre of the node. */
    readonly x: number;
    /** Start edge of the node. */
    readonly y: number;
    /** Visits a node before its children. */
    eachBefore(visit: (node: FlextreeNode<T>) => void): this;
  }

  export interface FlextreeLayout<T> {
    /** Positions the nodes in place. */
    (root: FlextreeNode<T>): FlextreeNode<T>;
    hierarchy(data: T): FlextreeNode<T>;
  }

  export interface FlextreeOptions<T> {
    children(data: T): readonly T[];
    nodeSize(node: FlextreeNode<T>): [xSize: number, ySize: number];
    spacing(a: FlextreeNode<T>, b: FlextreeNode<T>): number;
  }

  export function flextree<T>(options: FlextreeOptions<T>): FlextreeLayout<T>;
}
