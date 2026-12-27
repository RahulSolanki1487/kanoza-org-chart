import type { NodeView, OrgChartController } from 'kanoza-orgchart-core';
import { memo, useLayoutEffect, useRef } from 'react';

interface NodeCardProps {
  readonly node: NodeView;
  readonly controller: OrgChartController;
}

/** One card. It reports its layout size, and never takes a height from the snapshot. */
export const NodeCard = memo(function NodeCard({ node, controller }: NodeCardProps) {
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
  ];

  return (
    <div ref={element} className="kanoza-node" style={{ transform: `translate(${node.x}px, ${node.y}px)` }}>
      <button
        type="button"
        className={classes.filter(Boolean).join(' ')}
        data-testid={`kanoza-node-${id}`}
        onClick={() => controller.nodeClick(id)}
      >
        <span className="kanoza-avatar" aria-hidden="true">
          {node.photo ? <img className="kanoza-avatar-image" src={node.photo} alt="" /> : node.initials}
        </span>
        <span className="kanoza-card-text">
          <span className="kanoza-name">{node.name}</span>
          <span className="kanoza-title">{node.title}</span>
          <span className="kanoza-department">{node.department}</span>
        </span>
      </button>
      {node.expandable && (
        <button
          type="button"
          className="kanoza-toggle"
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
