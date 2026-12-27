<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue';
import { SCENARIO_CHOICES, parseScenario } from '../../shared';
import type { ScenarioKey } from '../../shared';
import Chart from './Chart.vue';

const CONTROLS: readonly ScenarioKey[] = ['mode', 'detail', 'custom', 'template', 'compact', 'toolbar', 'theme'];

const query = ref(window.location.search);
const scenario = computed(() => parseScenario(query.value));
const lastEvent = ref('');
watchEffect(() => {
  document.documentElement.dataset.bsTheme = scenario.value.theme;
});

function change(key: ScenarioKey, event: Event): void {
  const params = new URLSearchParams(query.value);
  params.set(key, (event.target as HTMLSelectElement).value);
  window.history.replaceState(null, '', `?${params}`);
  query.value = `?${params}`;
}
</script>

<template>
  <main class="demo">
    <div class="demo-controls">
      <label v-for="key in CONTROLS" :key="key">
        {{ key }}{{ ' ' }}
        <select :data-testid="`demo-${key}`" :value="scenario[key]" @change="change(key, $event)">
          <option v-for="value in SCENARIO_CHOICES[key]" :key="value">{{ value }}</option>
        </select>
      </label>
      <output data-testid="demo-event">{{ lastEvent }}</output>
    </div>
    <Chart :key="`${scenario.mode} ${scenario.errors}`" :scenario="scenario" @event="lastEvent = $event" />
  </main>
</template>
