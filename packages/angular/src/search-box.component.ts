import { APP_ID, ChangeDetectionStrategy, Component, ElementRef, Input, inject } from '@angular/core';
import type { AfterViewChecked } from '@angular/core';
import type { ChartSnapshot, OrgChartController } from 'kanoza-orgchart-core';

let boxes = 0;

@Component({
  selector: 'div[kanozaSearchBox]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'kanoza-search' },
  template: `
    <input
      type="search"
      class="kanoza-search-input"
      data-testid="kanoza-search-input"
      role="combobox"
      aria-label="Search people"
      aria-autocomplete="list"
      [attr.aria-expanded]="snapshot.search.open"
      [attr.aria-controls]="listId"
      [attr.aria-activedescendant]="activeId"
      placeholder="Search"
      autocomplete="off"
      [value]="snapshot.search.query"
      (input)="onInput($event)"
      (blur)="controller.closeSearch()"
      (keydown)="onKeyDown($event)"
    />
    <!-- Keeps the focus in the input, so that the list is still open when the click arrives. -->
    <div
      class="kanoza-search-popup"
      data-testid="kanoza-search-popup"
      [hidden]="snapshot.searchStatus === 'closed'"
      (mousedown)="$event.preventDefault()"
    >
      <ul [id]="listId" class="kanoza-search-results" role="listbox" data-testid="kanoza-search-results">
        @if (snapshot.search.open) {
          @for (result of snapshot.search.results; track result.id; let index = $index) {
            <li
              [id]="optionId(index)"
              role="option"
              [attr.aria-selected]="index === snapshot.search.activeIndex"
              [class]="
                index === snapshot.search.activeIndex
                  ? 'kanoza-search-result kanoza-search-result--active'
                  : 'kanoza-search-result'
              "
              [attr.data-testid]="'kanoza-search-result-' + result.id"
              (click)="controller.chooseResult(result.id)"
            >
              <span>{{ result.label }}</span>
              <span class="kanoza-details-label">{{ result.subtitle }}</span>
            </li>
          }
        }
      </ul>
      @if (snapshot.searchMessage) {
        <div class="kanoza-search-message" role="status" data-testid="kanoza-search-message">
          {{ snapshot.searchMessage }}
        </div>
      }
    </div>
  `,
})
export class SearchBoxComponent implements AfterViewChecked {
  @Input({ required: true }) snapshot!: ChartSnapshot;
  @Input({ required: true }) controller!: OrgChartController;

  readonly listId = `kanoza-search-${inject(APP_ID)}-${boxes++}`;
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private scrolledId: string | null = null;

  optionId(index: number): string {
    return `${this.listId}-${index}`;
  }

  get activeId(): string | null {
    const { open, activeIndex } = this.snapshot.search;
    return open && activeIndex >= 0 ? this.optionId(activeIndex) : null;
  }

  ngAfterViewChecked(): void {
    const { activeId } = this;
    if (activeId === this.scrolledId) return;
    this.scrolledId = activeId;
    // Only set after user input, so never on a server.
    if (activeId) this.element.nativeElement.querySelector(`[id="${activeId}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  onInput(event: Event): void {
    this.controller.setQuery((event.target as HTMLInputElement).value);
  }

  onKeyDown(event: KeyboardEvent): void {
    if (!this.controller.searchKeyDown(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
  }
}
