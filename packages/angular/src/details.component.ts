import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Input,
  afterNextRender,
  inject,
} from '@angular/core';
import type { TemplateRef } from '@angular/core';
import type { DetailsView, OrgChartController } from 'kanoza-orgchart-core';
import { AvatarComponent } from './avatar.component';
import { HtmlDirective } from './html.directive';
import type { OrgDetailContext } from './org-detail.directive';

const CONTAINERS = { panel: 'kanoza-panel', popover: 'kanoza-popover', inline: 'kanoza-details-inline' } as const;

/** The panel, popover or card details. */
@Component({
  selector: 'div[kanozaDetails]',
  standalone: true,
  imports: [AvatarComponent, HtmlDirective, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'containers[details.mode]',
    '[style.left.px]': 'details.position?.left',
    '[style.top.px]': 'details.position?.top',
    '[style.max-height.px]': 'details.position?.maxHeight',
    role: 'region',
    '[attr.aria-label]': "'Details of ' + details.heading",
    'data-testid': 'kanoza-details',
    '[attr.data-detail-mode]': 'details.mode',
  },
  template: `
    <div class="kanoza-details-header">
      @if (details.mode !== 'inline') {
        <span
          kanozaAvatar
          [photo]="details.photo"
          [initials]="details.initials"
          (photoError)="controller.reportPhotoError($event)"
        ></span>
      }
      <div class="kanoza-details-heading">
        @if (details.mode !== 'inline') {
          <strong>{{ details.heading }}</strong>
          <div class="kanoza-details-label">{{ details.subtitle }}</div>
        }
      </div>
      <button
        type="button"
        class="kanoza-button kanoza-details-close"
        data-testid="kanoza-details-close"
        aria-label="Close details"
        (click)="controller.closeDetails()"
      >×</button>
    </div>
    @if (details.body.kind === 'template') {
      <div class="kanoza-details-body" data-testid="kanoza-details-body" [kanozaHtml]="details.body.html"></div>
    } @else {
      <div class="kanoza-details-body" data-testid="kanoza-details-body">
        @if (details.body.kind === 'native') {
          @if (detailTemplate) {
            <ng-container *ngTemplateOutlet="detailTemplate; context: { $implicit: details.person }" />
          }
        } @else {
          <dl class="kanoza-details-list">
            @for (field of details.body.fields; track field.key) {
              <div class="kanoza-details-row" [attr.data-testid]="'kanoza-field-' + field.key">
                <dt class="kanoza-details-label">{{ field.label }}</dt>
                <dd class="kanoza-details-value">
                  @if (field.href) {
                    <a class="kanoza-details-link" [href]="field.href">{{ field.text }}</a>
                  } @else {{{ field.text }}}
                </dd>
              </div>
            }
          </dl>
        }
      </div>
    }
  `,
})
export class DetailsComponent {
  @Input({ required: true }) details!: DetailsView;
  @Input({ required: true }) controller!: OrgChartController;
  @Input() detailTemplate: TemplateRef<OrgDetailContext> | null = null;

  readonly containers = CONTAINERS;

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef);
    const destroyRef = inject(DestroyRef);
    // Browser only.
    afterNextRender(() => {
      // Inline details are part of the card, which reports its own size.
      if (this.details.mode === 'inline') return;
      const container = element.nativeElement;
      const observer = new ResizeObserver(() =>
        this.controller.reportDetailsSize(container.offsetWidth, container.offsetHeight),
      );
      observer.observe(container, { box: 'border-box' });
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
