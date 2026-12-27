<script setup lang="ts">
import { KanozaOrgChart } from 'kanoza-orgchart-vue';
import type { DataError, ExpandChangeEvent, NodeClickEvent } from 'kanoza-orgchart-vue';
import { ref } from 'vue';
import { demoDetailFields, demoDetailTemplate, demoFields, scenarioData } from '../../shared';
import type { Scenario } from '../../shared';

const props = defineProps<{ scenario: Scenario }>();
const emit = defineEmits<{ event: [text: string] }>();

const chart = ref<InstanceType<typeof KanozaOrgChart>>();
// A new `data` array rebuilds the chart, so it is made once; the parent remounts for other data.
const source = scenarioData(props.scenario);

const onNodeClick = ({ id }: NodeClickEvent) => emit('event', `nodeClick ${id}`);
const onExpandChange = ({ ids, expanded }: ExpandChangeEvent) =>
  emit('event', `${expanded ? 'expanded' : 'collapsed'} ${ids.join(', ')}`);
const onDataError = ({ type, ids }: DataError) => emit('event', `dataError ${type} ${ids.join(', ')}`);
</script>

<template>
  <div class="demo-controls">
    <button type="button" data-testid="demo-collapse-all" @click="chart?.collapseAll()">Collapse all</button>
    <button type="button" data-testid="demo-focus" @click="chart?.focusNode('E9')">Focus E9</button>
  </div>
  <div class="demo-chart">
    <KanozaOrgChart
      ref="chart"
      v-bind="source"
      :fields="demoFields"
      :detail-fields="scenario.fields === 'custom' ? demoDetailFields : undefined"
      :detail-mode="scenario.detail"
      :enable-custom-details="scenario.custom === '1'"
      :detail-template="scenario.template === 'native' ? undefined : demoDetailTemplate"
      :orientation="scenario.orientation"
      :compact="scenario.compact === '1'"
      :toolbar="scenario.toolbar === '1'"
      :initial-depth="scenario.depth"
      @node-click="onNodeClick"
      @expand-change="onExpandChange"
      @data-error="onDataError"
    >
      <template v-if="scenario.template !== 'html'" #detail="{ person }">
        <div data-testid="demo-native-detail">
          <p>
            <strong>{{ person.name }}</strong>
            <br />
            Custom Vue view of {{ person.title }}
          </p>
        </div>
      </template>
    </KanozaOrgChart>
  </div>
</template>
