import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { EXPORT_FORMATS } from 'kanoza-orgchart-core';
import type { ChartSnapshot, OrgChartController } from 'kanoza-orgchart-core';
import { SearchBoxComponent } from './search-box.component';

@Component({
  selector: 'div[kanozaToolbar]',
  standalone: true,
  imports: [SearchBoxComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kanoza-toolbar', 'data-testid': 'kanoza-toolbar' },
  template: `
    <div kanozaSearchBox [snapshot]="snapshot" [controller]="controller"></div>
    <button
      type="button"
      class="kanoza-button"
      data-testid="kanoza-orientation"
      [attr.aria-label]="'Orientation: ' + snapshot.orientation + '. Switch.'"
      (click)="controller.toggleOrientation()"
    >{{ snapshot.orientation === 'vertical' ? '↓ Vertical' : '→ Horizontal' }}</button>
    <button type="button" class="kanoza-button" data-testid="kanoza-expand-all" (click)="controller.expandAll()">Expand all</button>
    <button type="button" class="kanoza-button" data-testid="kanoza-fit" (click)="controller.fit()">Fit</button>
    <select
      #format
      class="kanoza-select"
      data-testid="kanoza-export-format"
      aria-label="Export format"
      (change)="controller.setExportFormat(format.value)"
    >
      @for (choice of formats; track choice.value) {
        <option [value]="choice.value" [selected]="choice.value === snapshot.exportFormat">{{ choice.label }}</option>
      }
    </select>
    <button
      type="button"
      class="kanoza-button kanoza-button--primary"
      data-testid="kanoza-export"
      [disabled]="snapshot.exportStatus === 'busy'"
      (click)="controller.requestExport()"
    >Export</button>
    @if (snapshot.exportStatus === 'failed') {
      <span class="kanoza-toolbar-error" role="alert" data-testid="kanoza-export-error">Export failed</span>
    }
  `,
})
export class ToolbarComponent {
  protected readonly formats = EXPORT_FORMATS;
  @Input({ required: true }) snapshot!: ChartSnapshot;
  @Input({ required: true }) controller!: OrgChartController;
}
