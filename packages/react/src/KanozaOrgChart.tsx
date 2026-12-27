import { createOrgChartController, toCssTransform } from 'kanoza-orgchart-core';
import type {
  DataError,
  ExpandChangeEvent,
  ExportFormat,
  NodeClickEvent,
  OrgChartController,
  OrgChartOptions,
  OrgNode,
} from 'kanoza-orgchart-core';
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { Details } from './Details';
import { NodeCard } from './NodeCard';
import { Toolbar } from './Toolbar';

export interface KanozaOrgChartProps extends OrgChartOptions {
  /** Your own details content. Used only with `enableCustomDetails`; it wins over `detailTemplate`. */
  readonly renderDetail?: (person: OrgNode) => ReactNode;
  readonly onNodeClick?: (event: NodeClickEvent) => void;
  readonly onExpandChange?: (event: ExpandChangeEvent) => void;
  readonly onDataError?: (error: DataError) => void;
}

export type KanozaOrgChartHandle = Pick<
  OrgChartController,
  'fit' | 'focusNode' | 'expandAll' | 'collapseAll' | 'exportAs'
>;

/** Every option is listed, so that a removed prop goes back to its default. */
function toOptions(props: KanozaOrgChartProps): OrgChartOptions {
  return {
    data: props.data,
    fields: props.fields,
    detailFields: props.detailFields,
    detailMode: props.detailMode,
    enableCustomDetails: props.enableCustomDetails,
    detailTemplate: props.detailTemplate,
    orientation: props.orientation,
    compact: props.compact,
    initialDepth: props.initialDepth,
    loadChildren: props.loadChildren,
    searchNodes: props.searchNodes,
    toolbar: props.toolbar,
  };
}

/**
 * The org chart. It fills its parent; import `kanoza-orgchart-core/styles.css` once.
 * Keep the `data` array the same between renders: a new one rebuilds the chart.
 */
export const KanozaOrgChart = forwardRef<KanozaOrgChartHandle, KanozaOrgChartProps>(
  function KanozaOrgChart(props, ref) {
    const [controller] = useState(() => {
      const created = createOrgChartController(toOptions(props));
      created.setNativeTemplate(props.renderDetail !== undefined);
      return created;
    });
    const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
    const { nodes, connectors, transform, details, legend } = snapshot;
    const { renderDetail } = props;
    const inlineId = details?.mode === 'inline' ? details.id : null;
    const viewport = useRef<HTMLDivElement>(null);
    const latest = useRef(props);

    useLayoutEffect(() => {
      latest.current = props;
    });

    // Listens before the options effect below, so that no event is missed. Undone and redone by StrictMode.
    useLayoutEffect(() => {
      controller.on('nodeClick', (event) => latest.current.onNodeClick?.(event));
      controller.on('expandChange', (event) => latest.current.onExpandChange?.(event));
      controller.on('dataError', (error) => latest.current.onDataError?.(error));
      controller.attach(viewport.current!);
      return () => controller.destroy();
    }, [controller]);

    useLayoutEffect(() => {
      controller.setOptions(toOptions(props));
      controller.setNativeTemplate(props.renderDetail !== undefined);
    });

    useImperativeHandle(
      ref,
      () => ({
        fit: () => controller.fit(),
        focusNode: (id: string) => controller.focusNode(id),
        expandAll: () => controller.expandAll(),
        collapseAll: () => controller.collapseAll(),
        exportAs: (format: ExportFormat) => controller.exportAs(format),
      }),
      [controller],
    );

    return (
      <div
        className="kanoza-orgchart"
        onKeyDown={(event) => {
          if (controller.keyDown(event.key)) event.preventDefault();
        }}
      >
        {snapshot.toolbar && <Toolbar snapshot={snapshot} controller={controller} />}
        <div className="kanoza-body">
          <div className="kanoza-canvas">
            <div ref={viewport} className="kanoza-viewport" data-testid="kanoza-viewport">
              <div
                className="kanoza-stage"
                data-testid="kanoza-stage"
                role="tree"
                aria-label="Organisation chart"
                style={{ transform: toCssTransform(transform) }}
              >
                <svg className="kanoza-connectors" width="1" height="1" overflow="visible" aria-hidden="true">
                  {connectors.map(({ id, kind, path }) => (
                    <path
                      key={id}
                      className={kind === 'dashed' ? 'kanoza-connector kanoza-connector--dotted' : 'kanoza-connector'}
                      d={path}
                    />
                  ))}
                </svg>
                {nodes.map((node) => {
                  const isInline = node.id === inlineId;
                  return (
                    <NodeCard
                      key={node.id}
                      node={node}
                      controller={controller}
                      details={isInline ? details : null}
                      renderDetail={isInline ? renderDetail : undefined}
                    />
                  );
                })}
              </div>
            </div>
            <div className="kanoza-zoom">
              <button
                type="button"
                className="kanoza-button"
                data-testid="kanoza-zoom-in"
                aria-label="Zoom in"
                onClick={() => controller.zoomIn()}
              >
                +
              </button>
              <button
                type="button"
                className="kanoza-button"
                data-testid="kanoza-zoom-out"
                aria-label="Zoom out"
                onClick={() => controller.zoomOut()}
              >
                −
              </button>
            </div>
            {legend && (
              <div className="kanoza-legend" data-testid="kanoza-legend">
                <span className="kanoza-legend-item">
                  <span className="kanoza-legend-line" />
                  Reports to
                </span>
                <span className="kanoza-legend-item">
                  <span className="kanoza-legend-line kanoza-legend-line--dotted" />
                  Dotted line
                </span>
              </div>
            )}
            {details?.mode === 'popover' && (
              <Details details={details} controller={controller} renderDetail={renderDetail} />
            )}
          </div>
          {details?.mode === 'panel' && (
            <Details details={details} controller={controller} renderDetail={renderDetail} />
          )}
        </div>
      </div>
    );
  },
);
