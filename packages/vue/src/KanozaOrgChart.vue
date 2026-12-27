<script setup lang="ts">
/**
 * The org chart. It fills its parent; import `kanoza-orgchart-core/styles.css` once.
 * Keep the `data` array the same: a new one rebuilds the chart.
 */
import { createOrgChartController, toCssTransform } from 'kanoza-orgchart-core';
import type {
  DataError,
  DetailMode,
  ExpandChangeEvent,
  ExportFormat,
  FieldDef,
  FieldMap,
  LoadChildren,
  NodeClickEvent,
  OrgChartOptions,
  OrgNode,
  OrgRow,
  Orientation,
  SearchNodes,
} from 'kanoza-orgchart-core';
import { computed, onBeforeUnmount, onBeforeUpdate, onMounted, ref, shallowRef, useSlots, watch } from 'vue';
import type { PropType } from 'vue';
import Details from './Details.vue';
import type { KanozaOrgChartHandle } from './handle';
import NodeCard from './NodeCard.vue';
import Toolbar from './Toolbar.vue';

// Booleans default to `undefined`, or Vue would turn an absent one into `false`.
const props = defineProps({
  data: { type: Array as PropType<readonly OrgRow[]>, required: true },
  fields: { type: Object as PropType<FieldMap>, default: undefined },
  detailFields: { type: Array as PropType<readonly FieldDef[]>, default: undefined },
  detailMode: { type: String as PropType<DetailMode>, default: undefined },
  enableCustomDetails: { type: Boolean, default: undefined },
  detailTemplate: { type: String, default: undefined },
  orientation: { type: String as PropType<Orientation>, default: undefined },
  compact: { type: Boolean, default: undefined },
  initialDepth: { type: Number, default: undefined },
  loadChildren: { type: Function as PropType<LoadChildren>, default: undefined },
  searchNodes: { type: Function as PropType<SearchNodes>, default: undefined },
  toolbar: { type: Boolean, default: undefined },
});

const emit = defineEmits<{
  nodeClick: [event: NodeClickEvent];
  expandChange: [event: ExpandChangeEvent];
  dataError: [error: DataError];
}>();

/** `#detail="{ person }"`: your own details content. Used only with `enableCustomDetails`; it wins over `detailTemplate`. */
defineSlots<{ detail?(props: { person: OrgNode }): unknown }>();
const slots = useSlots();

/** Every option is listed, so that a removed prop goes back to its default. */
function toOptions(): OrgChartOptions {
  return {
    data: props.data,
    fields: props.fields,
    detailFields: props.detailFields,
    detailMode: props.detailMode,
    enableCustomDetails: props.enableCustomDetails,
    detailTemplate: props.detailTemplate,
    orientation: props.orientation,
    compact: props.compact,
    initialDepth: props.initialDepth,
    loadChildren: props.loadChildren,
    searchNodes: props.searchNodes,
    toolbar: props.toolbar,
  };
}

const controller = createOrgChartController(toOptions());
controller.setNativeTemplate(slots.detail !== undefined);

const snapshot = shallowRef(controller.getSnapshot());
controller.subscribe(() => {
  snapshot.value = controller.getSnapshot();
});

watch(toOptions, (options) => controller.setOptions(options));
// Slots are not reactive, but a changed one renders the chart again.
onBeforeUpdate(() => controller.setNativeTemplate(slots.detail !== undefined));

const details = computed(() => snapshot.value.details);
const inlineId = computed(() => (details.value?.mode === 'inline' ? details.value.id : null));

const viewport = ref<HTMLDivElement>();

// Browser only, after the first render, so that an event may change what is already drawn.
onMounted(() => {
  controller.on('nodeClick', (event) => emit('nodeClick', event));
  controller.on('expandChange', (event) => emit('expandChange', event));
  controller.on('dataError', (error) => emit('dataError', error));
  controller.attach(viewport.value!);
});
onBeforeUnmount(() => controller.destroy());

function onKeyDown(event: KeyboardEvent): void {
  if (controller.keyDown(event.key)) event.preventDefault();
}

defineExpose<KanozaOrgChartHandle>({
  fit: () => controller.fit(),
  focusNode: (id: string) => controller.focusNode(id),
  expandAll: () => controller.expandAll(),
  collapseAll: () => controller.collapseAll(),
  exportAs: (format: ExportFormat) => controller.exportAs(format),
});
</script>

<template>
  <div class="kanoza-orgchart" @keydown="onKeyDown">
    <Toolbar v-if="snapshot.toolbar" :snapshot="snapshot" :controller="controller" />
    <div class="kanoza-body">
      <div class="kanoza-canvas">
        <div ref="viewport" class="kanoza-viewport" data-testid="kanoza-viewport">
          <div
            class="kanoza-stage"
            data-testid="kanoza-stage"
            role="tree"
            aria-label="Organisation chart"
            :style="{ transform: toCssTransform(snapshot.transform) }"
          >
            <svg class="kanoza-connectors" width="1" height="1" overflow="visible" aria-hidden="true">
              <path
                v-for="connector in snapshot.connectors"
                :key="connector.id"
                :class="['kanoza-connector', connector.kind === 'dashed' && 'kanoza-connector--dotted']"
                :d="connector.path"
              />
            </svg>
            <NodeCard
              v-for="node in snapshot.nodes"
              :key="node.id"
              :node="node"
              :controller="controller"
              :details="node.id === inlineId ? details : null"
              :render-detail="node.id === inlineId ? $slots.detail : undefined"
            />
          </div>
        </div>
        <div class="kanoza-zoom">
          <button
            type="button"
            class="kanoza-button"
            data-testid="kanoza-zoom-in"
            aria-label="Zoom in"
            @click="controller.zoomIn()"
          >+</button>
          <button
            type="button"
            class="kanoza-button"
            data-testid="kanoza-zoom-out"
            aria-label="Zoom out"
            @click="controller.zoomOut()"
          >−</button>
        </div>
        <div v-if="snapshot.legend" class="kanoza-legend" data-testid="kanoza-legend">
          <span class="kanoza-legend-item"><span class="kanoza-legend-line"></span>Reports to</span>
          <span class="kanoza-legend-item"><span class="kanoza-legend-line kanoza-legend-line--dotted"></span>Dotted line</span>
        </div>
        <Details
          v-if="details?.mode === 'popover'"
          :details="details"
          :controller="controller"
          :render-detail="$slots.detail"
        />
      </div>
      <Details
        v-if="details?.mode === 'panel'"
        :details="details"
        :controller="controller"
        :render-detail="$slots.detail"
      />
    </div>
  </div>
</template>
