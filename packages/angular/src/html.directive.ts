import { Directive, ElementRef, Input, Renderer2, inject } from '@angular/core';
import type { OnChanges } from '@angular/core';

/**
 * Sets `innerHTML` as it is, like React's `dangerouslySetInnerHTML`. `[innerHTML]` would strip the
 * developer's markup, such as `data-*` and `style`. Only for HTML from core's template renderer, which
 * escapes every value. Not exported.
 */
@Directive({ selector: '[kanozaHtml]', standalone: true })
export class HtmlDirective implements OnChanges {
  @Input({ required: true }) kanozaHtml!: string;

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);

  ngOnChanges(): void {
    this.renderer.setProperty(this.element.nativeElement, 'innerHTML', this.kanozaHtml);
  }
}
