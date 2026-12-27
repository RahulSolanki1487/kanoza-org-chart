import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import type { ElementRef } from '@angular/core';
import { reportBrokenImage } from 'kanoza-orgchart-core';

@Component({
  selector: 'span[kanozaAvatar]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kanoza-avatar', 'aria-hidden': 'true' },
  template: `@if (photo) {<img #image class="kanoza-avatar-image" [src]="photo" alt="" (error)="photoError.emit(photo)" />} @else {{{ initials }}}`,
})
export class AvatarComponent {
  @Input({ required: true }) photo!: string;
  @Input({ required: true }) initials!: string;
  /** The URL of a photo that could not be loaded. */
  @Output() readonly photoError = new EventEmitter<string>();

  /** A server-rendered image can fail before Angular listens. */
  @ViewChild('image') set image(element: ElementRef<HTMLImageElement> | undefined) {
    const { photo } = this;
    if (element) reportBrokenImage(element.nativeElement, () => this.photoError.emit(photo));
  }
}
