import type { DetailsView, NodeView, OrgChartController, OrgNode } from 'kanoza-orgchart-core';
import { memo, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Avatar, Details } from './Details';

interface NodeCardProps {
  readonly node: NodeView;
  readonly controller: OrgChartController;
  /** Set when this card shows its details inline. */
  readonly details: DetailsView | null;
  readonly renderDetail: ((person: OrgNode) => ReactNode) | undefined;
}

/** One card. It reports its layout size, and never takes a height from the snapshot. */
export const NodeCard = memo(function NodeCard({ node, controller, details, renderDetail }: NodeCardProps) {
  const element = useRef<HTMLDivElement>(null);
  const { id } = node;

  useLayoutEffect(() => {
    const card = element.current!;
    // offsetWidth and offsetHeight ignore the zoom of the stage.
    const observer = new ResizeObserver(() => controller.reportSize(id, card.offsetWidth, card.offsetHeight));
    observer.observe(card, { box: 'border-box' });
    return () => observer.disconnect();
  }, [controller, id]);

  const classes = [
    'kanoza-card',
    node.type !== 'person' && `kanoza-card--${node.type}`,
    node.selected && 'kanoza-card--selected',
    node.match && 'kanoza-card--match',
    node.loading && 'kanoza-card--loading',
    node.loadFailed && 'kanoza-card--failed',
  ];

  return (
    <div ref={element} className="kanoza-node" style={{ transform: `translate(${node.x}px, ${node.y}px)` }}>
      <div className={classes.filter(Boolean).join(' ')} data-testid={`kanoza-node-${id}`}>
        {node.type === 'assistant' && <span className="kanoza-badge">Assistant</span>}
        <button
          type="button"
          className="kanoza-card-main"
          role="treeitem"
          data-node-id={id}
          tabIndex={node.tabbable ? 0 : -1}
          aria-level={node.level}
          aria-posinset={node.posInSet}
          aria-setsize={node.setSize}
          aria-expanded={node.expandable ? node.expanded : undefined}
          aria-selected={node.selected}
          onClick={() => controller.nodeClick(id)}
          onFocus={() => controller.nodeFocus(id)}
          onKeyDown={(event) => {
            if (controller.nodeKeyDown(id, event)) event.preventDefault();
          }}
        >
          <Avatar photo={node.photo} initials={node.initials} controller={controller} />
          <span className="kanoza-card-text">
            <span className="kanoza-name">{node.name}</span>
            <span className="kanoza-title">{node.title}</span>
            <span className="kanoza-department">{node.department}</span>
          </span>
        </button>
        {node.loadFailed && (
          <span className="kanoza-card-error" role="alert" data-testid={`kanoza-load-failed-${id}`}>
            Could not load. Press + to retry.
          </span>
        )}
        {details && <Details details={details} controller={controller} renderDetail={renderDetail} />}
      </div>
      {node.expandable && (
        <button
          type="button"
          className="kanoza-toggle"
          tabIndex={-1}
          data-testid={`kanoza-toggle-${id}`}
          aria-expanded={node.expanded}
          aria-label={`${node.expanded ? 'Collapse' : 'Expand'} ${node.name}`}
          onClick={() => controller.toggle(id)}
        >
          {node.loading ? <span className="kanoza-spinner" /> : <span aria-hidden="true">{node.expanded ? '−' : '+'}</span>}
          {node.teamCount > 0 && <span>{node.teamCount}</span>}
        </button>
      )}
    </div>
  );
});
