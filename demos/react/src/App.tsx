import { KanozaOrgChart } from 'kanoza-orgchart-react';
import type { KanozaOrgChartHandle, Orientation } from 'kanoza-orgchart-react';
import { useRef, useState } from 'react';
import { demoFields, sampleRows } from '../../shared';

export function App() {
  const chart = useRef<KanozaOrgChartHandle>(null);
  const [orientation, setOrientation] = useState<Orientation>('vertical');
  const [lastEvent, setLastEvent] = useState('');

  return (
    <main className="demo">
      <div className="demo-controls">
        <button type="button" data-testid="demo-expand-all" onClick={() => chart.current?.expandAll()}>
          Expand all
        </button>
        <button type="button" data-testid="demo-collapse-all" onClick={() => chart.current?.collapseAll()}>
          Collapse all
        </button>
        <button type="button" data-testid="demo-fit" onClick={() => chart.current?.fit()}>
          Fit
        </button>
        <button
          type="button"
          data-testid="demo-orientation"
          onClick={() => setOrientation((current) => (current === 'vertical' ? 'horizontal' : 'vertical'))}
        >
          Orientation: {orientation}
        </button>
        <output data-testid="demo-event">{lastEvent}</output>
      </div>
      <div className="demo-chart">
        <KanozaOrgChart
          ref={chart}
          data={sampleRows}
          fields={demoFields}
          orientation={orientation}
          onNodeClick={({ id }) => setLastEvent(`nodeClick ${id}`)}
          onExpandChange={({ ids, expanded }) => setLastEvent(`${expanded ? 'expanded' : 'collapsed'} ${ids.join(', ')}`)}
          onDataError={({ type, ids }) => setLastEvent(`dataError ${type} ${ids.join(', ')}`)}
        />
      </div>
    </main>
  );
}
