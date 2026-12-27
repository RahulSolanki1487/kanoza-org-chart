import { KanozaOrgChart } from 'kanoza-orgchart-react';
import type { KanozaOrgChartHandle, OrgNode } from 'kanoza-orgchart-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  SCENARIO_CHOICES,
  demoDetailFields,
  demoDetailTemplate,
  demoFields,
  parseScenario,
  scenarioData,
} from '../../shared';
import type { Scenario, ScenarioKey } from '../../shared';

const CONTROLS: readonly ScenarioKey[] = ['mode', 'detail', 'custom', 'template', 'compact', 'toolbar', 'theme'];

const renderNativeDetail = (person: OrgNode) => (
  <div data-testid="demo-native-detail">
    <p>
      <strong>{person.name}</strong>
      <br />
      Custom React view of {person.title}
    </p>
  </div>
);

function Chart({ scenario, onEvent }: { scenario: Scenario; onEvent: (text: string) => void }) {
  const chart = useRef<KanozaOrgChartHandle>(null);
  // A new `data` array rebuilds the chart, so it is made once; the parent remounts for other data.
  const [source] = useState(() => scenarioData(scenario));

  return (
    <>
      <div className="demo-controls">
        <button type="button" data-testid="demo-collapse-all" onClick={() => chart.current?.collapseAll()}>
          Collapse all
        </button>
        <button type="button" data-testid="demo-focus" onClick={() => chart.current?.focusNode('E9')}>
          Focus E9
        </button>
      </div>
      <div className="demo-chart">
        <KanozaOrgChart
          ref={chart}
          {...source}
          fields={demoFields}
          detailFields={scenario.fields === 'custom' ? demoDetailFields : undefined}
          detailMode={scenario.detail}
          enableCustomDetails={scenario.custom === '1'}
          detailTemplate={scenario.template === 'native' ? undefined : demoDetailTemplate}
          renderDetail={scenario.template === 'html' ? undefined : renderNativeDetail}
          orientation={scenario.orientation}
          compact={scenario.compact === '1'}
          toolbar={scenario.toolbar === '1'}
          initialDepth={scenario.depth}
          onNodeClick={({ id }) => onEvent(`nodeClick ${id}`)}
          onExpandChange={({ ids, expanded }) => onEvent(`${expanded ? 'expanded' : 'collapsed'} ${ids.join(', ')}`)}
          onDataError={({ type, ids }) => onEvent(`dataError ${type} ${ids.join(', ')}`)}
        />
      </div>
    </>
  );
}

export function App() {
  const [query, setQuery] = useState(() => window.location.search);
  const scenario = useMemo(() => parseScenario(query), [query]);
  const [lastEvent, setLastEvent] = useState('');

  useLayoutEffect(() => {
    document.documentElement.dataset.bsTheme = scenario.theme;
  }, [scenario.theme]);

  const change = (key: ScenarioKey, value: string) => {
    const params = new URLSearchParams(query);
    params.set(key, value);
    window.history.replaceState(null, '', `?${params}`);
    setQuery(`?${params}`);
  };

  return (
    <main className="demo">
      <div className="demo-controls">
        {CONTROLS.map((key) => (
          <label key={key}>
            {key}{' '}
            <select data-testid={`demo-${key}`} value={scenario[key]} onChange={(event) => change(key, event.target.value)}>
              {SCENARIO_CHOICES[key].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        ))}
        <output data-testid="demo-event">{lastEvent}</output>
      </div>
      <Chart key={`${scenario.mode} ${scenario.errors}`} scenario={scenario} onEvent={setLastEvent} />
    </main>
  );
}
