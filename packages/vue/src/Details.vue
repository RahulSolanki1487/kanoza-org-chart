<script setup lang="ts">
import type { DetailsView, OrgChartController } from 'kanoza-orgchart-core';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import Avatar from './Avatar.vue';
import { NativeDetail } from './native-detail';
import type { RenderDetail } from './native-detail';

/** The panel, popover or card details. */
const props = defineProps<{
  details: DetailsView;
  controller: OrgChartController;
  renderDetail?: RenderDetail | undefined;
}>();

const CONTAINERS = { panel: 'kanoza-panel', popover: 'kanoza-popover', inline: 'kanoza-details-inline' } as const;

const isInline = computed(() => props.details.mode === 'inline');
const position = computed(() => {
  const place = props.details.position;
  return place && { left: `${place.left}px`, top: `${place.top}px`, maxHeight: `${place.maxHeight}px` };
});

const element = ref<HTMLDivElement>();
let observer: ResizeObserver | undefined;

onMounted(() => {
  // Inline details are part of the card, which reports its own size.
  if (isInline.value) return;
  const container = element.value!;
  observer = new ResizeObserver(() =>
    props.controller.reportDetailsSize(container.offsetWidth, container.offsetHeight),
  );
  observer.observe(container, { box: 'border-box' });
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div
    ref="element"
    :class="CONTAINERS[details.mode]"
    :style="position ?? undefined"
    role="region"
    :aria-label="`Details of ${details.heading}`"
    data-testid="kanoza-details"
    :data-detail-mode="details.mode"
  >
    <div class="kanoza-details-header">
      <Avatar
        v-if="!isInline"
        :photo="details.photo"
        :initials="details.initials"
        @photo-error="controller.reportPhotoError($event)"
      />
      <div class="kanoza-details-heading">
        <template v-if="!isInline">
          <strong>{{ details.heading }}</strong>
          <div class="kanoza-details-label">{{ details.subtitle }}</div>
        </template>
      </div>
      <button
        type="button"
        class="kanoza-button kanoza-details-close"
        data-testid="kanoza-details-close"
        aria-label="Close details"
        @click="controller.closeDetails()"
      >×</button>
    </div>
    <!-- The core escapes the values in a template. -->
    <!-- eslint-disable vue/no-v-html -->
    <div
      v-if="details.body.kind === 'template'"
      class="kanoza-details-body"
      data-testid="kanoza-details-body"
      v-html="details.body.html"
    ></div>
    <!-- eslint-enable vue/no-v-html -->
    <div v-else class="kanoza-details-body" data-testid="kanoza-details-body">
      <template v-if="details.body.kind === 'native'">
        <NativeDetail v-if="renderDetail" :render="renderDetail" :person="details.person" />
      </template>
      <dl v-else class="kanoza-details-list">
        <div
          v-for="field in details.body.fields"
          :key="field.key"
          class="kanoza-details-row"
          :data-testid="`kanoza-field-${field.key}`"
        >
          <dt class="kanoza-details-label">{{ field.label }}</dt>
          <dd class="kanoza-details-value">
            <a v-if="field.href" class="kanoza-details-link" :href="field.href">{{ field.text }}</a>
            <template v-else>{{ field.text }}</template>
          </dd>
        </div>
      </dl>
    </div>
  </div>
</template>
