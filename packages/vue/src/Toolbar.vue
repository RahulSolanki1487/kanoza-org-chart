<script setup lang="ts">
import type { ChartSnapshot, OrgChartController } from 'kanoza-orgchart-core';
import SearchBox from './SearchBox.vue';

defineProps<{ snapshot: ChartSnapshot; controller: OrgChartController }>();
</script>

<template>
  <div class="kanoza-toolbar" data-testid="kanoza-toolbar">
    <SearchBox :snapshot="snapshot" :controller="controller" />
    <button
      type="button"
      class="kanoza-button"
      data-testid="kanoza-orientation"
      :aria-label="`Orientation: ${snapshot.orientation}. Switch.`"
      @click="controller.toggleOrientation()"
    >{{ snapshot.orientation === 'vertical' ? '↓ Vertical' : '→ Horizontal' }}</button>
    <button type="button" class="kanoza-button" data-testid="kanoza-expand-all" @click="controller.expandAll()">Expand all</button>
    <button type="button" class="kanoza-button" data-testid="kanoza-fit" @click="controller.fit()">Fit</button>
    <button
      type="button"
      class="kanoza-button kanoza-button--primary"
      data-testid="kanoza-export"
      :disabled="snapshot.exportStatus === 'busy'"
      @click="controller.requestExport()"
    >Export</button>
    <span
      v-if="snapshot.exportStatus === 'failed'"
      class="kanoza-toolbar-error"
      role="alert"
      data-testid="kanoza-export-error"
    >Export failed</span>
  </div>
</template>
