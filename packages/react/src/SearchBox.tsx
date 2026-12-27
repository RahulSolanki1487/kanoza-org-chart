import type { ChartSnapshot, OrgChartController } from 'kanoza-orgchart-core';
import { useId, useLayoutEffect } from 'react';

interface SearchBoxProps {
  readonly snapshot: ChartSnapshot;
  readonly controller: OrgChartController;
}

export function SearchBox({ snapshot: { search, searchStatus, searchMessage }, controller }: SearchBoxProps) {
  const listId = useId();
  const optionId = (index: number) => `${listId}-${index}`;
  const activeId = search.open && search.activeIndex >= 0 ? optionId(search.activeIndex) : undefined;

  useLayoutEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  return (
    <div className="kanoza-search">
      <input
        type="search"
        className="kanoza-search-input"
        data-testid="kanoza-search-input"
        role="combobox"
        aria-label="Search people"
        aria-autocomplete="list"
        aria-expanded={search.open}
        aria-controls={listId}
        aria-activedescendant={activeId}
        placeholder="Search"
        autoComplete="off"
        value={search.query}
        onChange={(event) => controller.setQuery(event.target.value)}
        onBlur={() => controller.closeSearch()}
        onKeyDown={(event) => {
          if (!controller.searchKeyDown(event.key)) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      />
      {/* Keeps the focus in the input, so that the list is still open when the click arrives. */}
      <div
        className="kanoza-search-popup"
        data-testid="kanoza-search-popup"
        hidden={searchStatus === 'closed'}
        onMouseDown={(event) => event.preventDefault()}
      >
        <ul id={listId} className="kanoza-search-results" role="listbox" data-testid="kanoza-search-results">
          {search.open &&
            search.results.map((result, index) => (
              <li
                key={result.id}
                id={optionId(index)}
                role="option"
                aria-selected={index === search.activeIndex}
                className={
                  index === search.activeIndex
                    ? 'kanoza-search-result kanoza-search-result--active'
                    : 'kanoza-search-result'
                }
                data-testid={`kanoza-search-result-${result.id}`}
                onClick={() => controller.chooseResult(result.id)}
              >
                <span>{result.label}</span>
                <span className="kanoza-details-label">{result.subtitle}</span>
              </li>
            ))}
        </ul>
        {searchMessage && (
          <div className="kanoza-search-message" role="status" data-testid="kanoza-search-message">
            {searchMessage}
          </div>
        )}
      </div>
    </div>
  );
}
