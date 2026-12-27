<script setup lang="ts">
import type { ChartSnapshot, OrgChartController } from 'kanoza-orgchart-core';
import { computed, useId, watch } from 'vue';

const props = defineProps<{ snapshot: ChartSnapshot; controller: OrgChartController }>();

const listId = useId();
const optionId = (index: number) => `${listId}-${index}`;
const activeId = computed(() => {
  const { open, activeIndex } = props.snapshot.search;
  return open && activeIndex >= 0 ? optionId(activeIndex) : undefined;
});

// Only set after user input, so never on a server.
watch(
  activeId,
  (id) => {
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'nearest' });
  },
  { flush: 'post' },
);

function onInput(event: Event): void {
  props.controller.setQuery((event.target as HTMLInputElement).value);
}

function onKeyDown(event: KeyboardEvent): void {
  if (!props.controller.searchKeyDown(event.key)) return;
  event.preventDefault();
  event.stopPropagation();
}
</script>

<template>
  <div class="kanoza-search">
    <input
      type="search"
      class="kanoza-search-input"
      data-testid="kanoza-search-input"
      role="combobox"
      aria-label="Search people"
      aria-autocomplete="list"
      :aria-expanded="snapshot.search.open"
      :aria-controls="listId"
      :aria-activedescendant="activeId"
      placeholder="Search"
      autocomplete="off"
      :value="snapshot.search.query"
      @input="onInput"
      @blur="controller.closeSearch()"
      @keydown="onKeyDown"
    />
    <!-- Keeps the focus in the input, so that the list is still open when the click arrives. -->
    <div
      class="kanoza-search-popup"
      data-testid="kanoza-search-popup"
      :hidden="snapshot.searchStatus === 'closed'"
      @mousedown.prevent
    >
      <ul :id="listId" class="kanoza-search-results" role="listbox" data-testid="kanoza-search-results">
        <template v-if="snapshot.search.open">
          <li
            v-for="(result, index) in snapshot.search.results"
            :id="optionId(index)"
            :key="result.id"
            role="option"
            :aria-selected="index === snapshot.search.activeIndex"
            :class="[
              'kanoza-search-result',
              index === snapshot.search.activeIndex && 'kanoza-search-result--active',
            ]"
            :data-testid="`kanoza-search-result-${result.id}`"
            @click="controller.chooseResult(result.id)"
          >
            <span>{{ result.label }}</span>
            <span class="kanoza-details-label">{{ result.subtitle }}</span>
          </li>
        </template>
      </ul>
      <div
        v-if="snapshot.searchMessage"
        class="kanoza-search-message"
        role="status"
        data-testid="kanoza-search-message"
      >{{ snapshot.searchMessage }}</div>
    </div>
  </div>
</template>
