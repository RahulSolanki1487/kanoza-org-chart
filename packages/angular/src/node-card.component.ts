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
import type { DetailsView, NodeView, OrgChartController } from 'kanoza-orgchart-core';
import { AvatarComponent } from './avatar.component';
import { DetailsComponent } from './details.component';
import type { OrgDetailContext } from './org-detail.directive';

/** One card. It reports its layout size, and never takes a height from the snapshot. */
@Component({
  selector: 'div[kanozaNode]',
  standalone: true,
  imports: [AvatarComponent, DetailsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'kanoza-node',
    '[style.transform]': "'translate(' + node.x + 'px, ' + node.y + 'px)'",
  },
  template: `
    <div [class]="classes" [attr.data-testid]="'kanoza-node-' + node.id">
      @if (node.type === 'assistant') {
        <span class="kanoza-badge">Assistant</span>
      }
      <button
        type="button"
        class="kanoza-card-main"
        role="treeitem"
        [attr.data-node-id]="node.id"
        [attr.tabindex]="node.tabbable ? 0 : -1"
        [attr.aria-level]="node.level"
        [attr.aria-posinset]="node.posInSet"
        [attr.aria-setsize]="node.setSize"
        [attr.aria-expanded]="node.expandable ? node.expanded : null"
        [attr.aria-selected]="node.selected"
        (click)="controller.nodeClick(node.id)"
        (focus)="controller.nodeFocus(node.id)"
        (keydown)="onKeyDown($event)"
      >
        <span kanozaAvatar [photo]="node.photo" [initials]="node.initials" (photoError)="controller.reportPhotoError($event)"></span>
        <span class="kanoza-card-text">
          <span class="kanoza-name">{{ node.name }}</span>
          <span class="kanoza-title">{{ node.title }}</span>
          <span class="kanoza-department">{{ node.department }}</span>
        </span>
      </button>
      @if (node.loadFailed) {
        <span class="kanoza-card-error" role="alert" [attr.data-testid]="'kanoza-load-failed-' + node.id"
          >Could not load. Press + to retry.</span
        >
      }
      @if (details) {
        <div kanozaDetails [details]="details" [controller]="controller" [detailTemplate]="detailTemplate"></div>
      }
    </div>
    @if (node.expandable) {
      <button
        type="button"
        class="kanoza-toggle"
        tabindex="-1"
        [attr.data-testid]="'kanoza-toggle-' + node.id"
        [attr.aria-expanded]="node.expanded"
        [attr.aria-label]="(node.expanded ? 'Collapse ' : 'Expand ') + node.name"
        (click)="controller.toggle(node.id)"
      >
        @if (node.loading) {
          <span class="kanoza-spinner"></span>
        } @else {
          <span aria-hidden="true">{{ node.expanded ? '−' : '+' }}</span>
        }
        @if (node.teamCount > 0) {
          <span>{{ node.teamCount }}</span>
        }
      </button>
    }
  `,
})
export class NodeCardComponent {
  @Input({ required: true }) node!: NodeView;
  @Input({ required: true }) controller!: OrgChartController;
  /** Set when this card shows its details inline. */
  @Input() details: DetailsView | null = null;
  @Input() detailTemplate: TemplateRef<OrgDetailContext> | null = null;

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef);
    const destroyRef = inject(DestroyRef);
    // Browser only.
    afterNextRender(() => {
      const card = element.nativeElement;
      const { id } = this.node;
      // offsetWidth and offsetHeight ignore the zoom of the stage.
      const observer = new ResizeObserver(() => this.controller.reportSize(id, card.offsetWidth, card.offsetHeight));
      observer.observe(card, { box: 'border-box' });
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (this.controller.nodeKeyDown(this.node.id, event)) event.preventDefault();
  }

  get classes(): string {
    const { node } = this;
    return [
      'kanoza-card',
      node.type !== 'person' && `kanoza-card--${node.type}`,
      node.selected && 'kanoza-card--selected',
      node.match && 'kanoza-card--match',
      node.loading && 'kanoza-card--loading',
      node.loadFailed && 'kanoza-card--failed',
    ]
      .filter(Boolean)
      .join(' ');
  }
}
