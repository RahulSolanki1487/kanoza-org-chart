import { EXPORT_FORMATS } from 'kanoza-orgchart-core';
import type { ChartSnapshot, OrgChartController } from 'kanoza-orgchart-core';
import { SearchBox } from './SearchBox';

interface ToolbarProps {
  readonly snapshot: ChartSnapshot;
  readonly controller: OrgChartController;
}

export function Toolbar({ snapshot, controller }: ToolbarProps) {
  return (
    <div className="kanoza-toolbar" data-testid="kanoza-toolbar">
      <SearchBox snapshot={snapshot} controller={controller} />
      <button
        type="button"
        className="kanoza-button"
        data-testid="kanoza-orientation"
        aria-label={`Orientation: ${snapshot.orientation}. Switch.`}
        onClick={() => controller.toggleOrientation()}
      >
        {snapshot.orientation === 'vertical' ? '↓ Vertical' : '→ Horizontal'}
      </button>
      <button type="button" className="kanoza-button" data-testid="kanoza-expand-all" onClick={() => controller.expandAll()}>
        Expand all
      </button>
      <button type="button" className="kanoza-button" data-testid="kanoza-fit" onClick={() => controller.fit()}>
        Fit
      </button>
      <select
        className="kanoza-select"
        data-testid="kanoza-export-format"
        aria-label="Export format"
        value={snapshot.exportFormat}
        onChange={(event) => controller.setExportFormat(event.target.value)}
      >
        {EXPORT_FORMATS.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="kanoza-button kanoza-button--primary"
        data-testid="kanoza-export"
        disabled={snapshot.exportStatus === 'busy'}
        onClick={() => controller.requestExport()}
      >
        Export
      </button>
      {snapshot.exportStatus === 'failed' && (
        <span className="kanoza-toolbar-error" role="alert" data-testid="kanoza-export-error">
          Export failed
        </span>
      )}
    </div>
  );
}
