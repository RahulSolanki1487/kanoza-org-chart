<script setup lang="ts">
import type { DetailsView, NodeView, OrgChartController } from 'kanoza-orgchart-core';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import Avatar from './Avatar.vue';
import Details from './Details.vue';
import type { RenderDetail } from './native-detail';

/** One card. It reports its layout size, and never takes a height from the snapshot. */
const props = defineProps<{
  node: NodeView;
  controller: OrgChartController;
  /** Set when this card shows its details inline. */
  details: DetailsView | null;
  renderDetail?: RenderDetail | undefined;
}>();

const classes = computed(() => [
  'kanoza-card',
  props.node.type !== 'person' && `kanoza-card--${props.node.type}`,
  props.node.selected && 'kanoza-card--selected',
  props.node.match && 'kanoza-card--match',
  props.node.loading && 'kanoza-card--loading',
  props.node.loadFailed && 'kanoza-card--failed',
]);

function onKeyDown(event: KeyboardEvent): void {
  if (props.controller.nodeKeyDown(props.node.id, event)) event.preventDefault();
}

const element = ref<HTMLDivElement>();
let observer: ResizeObserver | undefined;

onMounted(() => {
  const card = element.value!;
  const { id } = props.node;
  // offsetWidth and offsetHeight ignore the zoom of the stage.
  observer = new ResizeObserver(() => props.controller.reportSize(id, card.offsetWidth, card.offsetHeight));
  observer.observe(card, { box: 'border-box' });
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div ref="element" class="kanoza-node" :style="{ transform: `translate(${node.x}px, ${node.y}px)` }">
    <div :class="classes" :data-testid="`kanoza-node-${node.id}`">
      <span v-if="node.type === 'assistant'" class="kanoza-badge">Assistant</span>
      <button
        type="button"
        class="kanoza-card-main"
        role="treeitem"
        :data-node-id="node.id"
        :tabindex="node.tabbable ? 0 : -1"
        :aria-level="node.level"
        :aria-posinset="node.posInSet"
        :aria-setsize="node.setSize"
        :aria-expanded="node.expandable ? node.expanded : undefined"
        :aria-selected="node.selected"
        @click="controller.nodeClick(node.id)"
        @focus="controller.nodeFocus(node.id)"
        @keydown="onKeyDown"
      >
        <Avatar :photo="node.photo" :initials="node.initials" @photo-error="controller.reportPhotoError($event)" />
        <span class="kanoza-card-text">
          <span class="kanoza-name">{{ node.name }}</span>
          <span class="kanoza-title">{{ node.title }}</span>
          <span class="kanoza-department">{{ node.department }}</span>
        </span>
      </button>
      <span
        v-if="node.loadFailed"
        class="kanoza-card-error"
        role="alert"
        :data-testid="`kanoza-load-failed-${node.id}`"
      >Could not load. Press + to retry.</span>
      <Details v-if="details" :details="details" :controller="controller" :render-detail="renderDetail" />
    </div>
    <button
      v-if="node.expandable"
      type="button"
      class="kanoza-toggle"
      tabindex="-1"
      :data-testid="`kanoza-toggle-${node.id}`"
      :aria-expanded="node.expanded"
      :aria-label="`${node.expanded ? 'Collapse' : 'Expand'} ${node.name}`"
      @click="controller.toggle(node.id)"
    >
      <span v-if="node.loading" class="kanoza-spinner"></span>
      <span v-else aria-hidden="true">{{ node.expanded ? '−' : '+' }}</span>
      <span v-if="node.teamCount > 0">{{ node.teamCount }}</span>
    </button>
  </div>
</template>
