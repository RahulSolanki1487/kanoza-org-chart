import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'span[kanozaAvatar]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kanoza-avatar', 'aria-hidden': 'true' },
  template: `@if (photo) {<img class="kanoza-avatar-image" [src]="photo" alt="" />} @else {{{ initials }}}`,
})
export class AvatarComponent {
  @Input({ required: true }) photo!: string;
  @Input({ required: true }) initials!: string;
}
