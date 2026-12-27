import {
  ChangeDetectionStrategy,
  Component,
  ContentChild,
  ElementRef,
  EventEmitter,
  Injector,
  Input,
  NgZone,
  Output,
  ViewChild,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import type { AfterContentChecked, OnChanges, OnDestroy, OnInit, TemplateRef } from '@angular/core';
import { createOrgChartController, toCssTransform } from 'kanoza-orgchart-core';
import type {
  ChartSnapshot,
  DataError,
  DetailMode,
  ExpandChangeEvent,
  ExportFormat,
  FieldDef,
  FieldMap,
  LoadChildren,
  NodeClickEvent,
  OrgChartController,
  OrgChartOptions,
  OrgRow,
  Orientation,
  SearchNodes,
} from 'kanoza-orgchart-core';
import { DetailsComponent } from './details.component';
import { NodeCardComponent } from './node-card.component';
import { OrgDetailDirective } from './org-detail.directive';
import type { OrgDetailContext } from './org-detail.directive';
import { ToolbarComponent } from './toolbar.component';

/**
 * The org chart. It fills its parent; include `kanoza-orgchart-core/styles.css` once.
 * Keep the `data` array the same: a new one rebuilds the chart.
 */
@Component({
  selector: 'kanoza-orgchart',
  standalone: true,
  imports: [DetailsComponent, NodeCardComponent, ToolbarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kanoza-orgchart', '(keydown)': 'onKeyDown($event)' },
  template: `
    @let view = snapshot();
    @let details = view.details;
    @if (view.toolbar) {
      <div kanozaToolbar [snapshot]="view" [controller]="controller"></div>
    }
    <div class="kanoza-body">
      <div class="kanoza-canvas">
        <div #viewport class="kanoza-viewport" data-testid="kanoza-viewport">
          <div
            class="kanoza-stage"
            data-testid="kanoza-stage"
            role="tree"
            aria-label="Organisation chart"
            [style.transform]="toCssTransform(view.transform)"
          >
            <svg class="kanoza-connectors" width="1" height="1" overflow="visible" aria-hidden="true">
              @for (connector of view.connectors; track connector.id) {
                <svg:path
                  [attr.class]="
                    connector.kind === 'dashed' ? 'kanoza-connector kanoza-connector--dotted' : 'kanoza-connector'
                  "
                  [attr.d]="connector.path"
                />
              }
            </svg>
            @for (node of view.nodes; track node.id) {
              @let isInline = details?.mode === 'inline' && details?.id === node.id;
              <div
                kanozaNode
                [node]="node"
                [controller]="controller"
                [details]="isInline ? details : null"
                [detailTemplate]="isInline ? nativeTemplate() : null"
              ></div>
            }
          </div>
        </div>
        <div class="kanoza-zoom">
          <button
            type="button"
            class="kanoza-button"
            data-testid="kanoza-zoom-in"
            aria-label="Zoom in"
            (click)="controller.zoomIn()"
          >+</button>
          <button
            type="button"
            class="kanoza-button"
            data-testid="kanoza-zoom-out"
            aria-label="Zoom out"
            (click)="controller.zoomOut()"
          >−</button>
        </div>
        @if (view.legend) {
          <div class="kanoza-legend" data-testid="kanoza-legend">
            <span class="kanoza-legend-item"><span class="kanoza-legend-line"></span>Reports to</span>
            <span class="kanoza-legend-item"
              ><span class="kanoza-legend-line kanoza-legend-line--dotted"></span>Dotted line</span
            >
          </div>
        }
        @if (details && details.mode === 'popover') {
          <div kanozaDetails [details]="details" [controller]="controller" [detailTemplate]="nativeTemplate()"></div>
        }
      </div>
      @if (details && details.mode === 'panel') {
        <div kanozaDetails [details]="details" [controller]="controller" [detailTemplate]="nativeTemplate()"></div>
      }
    </div>
  `,
})
export class KanozaOrgChartComponent implements OnChanges, OnInit, AfterContentChecked, OnDestroy {
  @Input({ required: true }) data!: readonly OrgRow[];
  @Input() fields: FieldMap | undefined;
  @Input() detailFields: readonly FieldDef[] | undefined;
  @Input() detailMode: DetailMode | undefined;
  @Input() enableCustomDetails: boolean | undefined;
  @Input() detailTemplate: string | undefined;
  @Input() orientation: Orientation | undefined;
  @Input() compact: boolean | undefined;
  @Input() initialDepth: number | undefined;
  @Input() loadChildren: LoadChildren | undefined;
  @Input() searchNodes: SearchNodes | undefined;
  @Input() toolbar: boolean | undefined;

  @Output() readonly nodeClick = new EventEmitter<NodeClickEvent>();
  @Output() readonly expandChange = new EventEmitter<ExpandChangeEvent>();
  @Output() readonly dataError = new EventEmitter<DataError>();

  @ContentChild(OrgDetailDirective) private detail?: OrgDetailDirective;
  @ViewChild('viewport', { static: true }) private viewport!: ElementRef<HTMLElement>;

  protected controller!: OrgChartController;
  protected readonly snapshot = signal<ChartSnapshot>(undefined!);
  protected readonly nativeTemplate = signal<TemplateRef<OrgDetailContext> | null>(null);
  protected readonly toCssTransform = toCssTransform;

  private readonly injector = inject(Injector);
  private readonly zone = inject(NgZone);

  constructor() {
    // Browser only, after the first render, so that an output may change what is already drawn.
    afterNextRender(() => {
      // Outside the zone, so that panning does not check the whole app. Outputs go back in.
      this.zone.runOutsideAngular(() => {
        this.controller.on('nodeClick', (event) => this.zone.run(() => this.nodeClick.emit(event)));
        this.controller.on('expandChange', (event) => this.zone.run(() => this.expandChange.emit(event)));
        this.controller.on('dataError', (error) => this.zone.run(() => this.dataError.emit(error)));
        this.controller.attach(this.viewport.nativeElement);
      });
    });
  }

  ngOnChanges(): void {
    // The first options go to the constructor of the controller. Later ones are applied after rendering.
    if (!this.controller) return;
    afterNextRender(() => this.controller.setOptions(this.toOptions()), { injector: this.injector });
  }

  ngOnInit(): void {
    this.controller = createOrgChartController(this.toOptions());
    this.controller.subscribe(() => this.snapshot.set(this.controller.getSnapshot()));
    this.snapshot.set(this.controller.getSnapshot());
  }

  ngAfterContentChecked(): void {
    this.nativeTemplate.set(this.detail?.template ?? null);
    this.controller.setNativeTemplate(this.detail !== undefined);
  }

  ngOnDestroy(): void {
    this.controller.destroy();
  }

  fit(): void {
    this.controller.fit();
  }

  focusNode(id: string): void {
    this.controller.focusNode(id);
  }

  expandAll(): void {
    this.controller.expandAll();
  }

  collapseAll(): void {
    this.controller.collapseAll();
  }

  exportAs(format: ExportFormat): Promise<void> {
    return this.controller.exportAs(format);
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (this.controller.keyDown(event.key)) event.preventDefault();
  }

  /** Every option is listed, so that a removed input goes back to its default. */
  private toOptions(): OrgChartOptions {
    return {
      data: this.data,
      fields: this.fields,
      detailFields: this.detailFields,
      detailMode: this.detailMode,
      enableCustomDetails: this.enableCustomDetails,
      detailTemplate: this.detailTemplate,
      orientation: this.orientation,
      compact: this.compact,
      initialDepth: this.initialDepth,
      loadChildren: this.loadChildren,
      searchNodes: this.searchNodes,
      toolbar: this.toolbar,
    };
  }
}
