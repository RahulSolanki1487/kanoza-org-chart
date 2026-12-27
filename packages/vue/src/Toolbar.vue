<script setup lang="ts">
import { EXPORT_FORMATS } from 'kanoza-orgchart-core';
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
    <select
      class="kanoza-select"
      data-testid="kanoza-export-format"
      aria-label="Export format"
      :value="snapshot.exportFormat"
      @change="controller.setExportFormat(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="format in EXPORT_FORMATS" :key="format.value" :value="format.value">{{ format.label }}</option>
    </select>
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
