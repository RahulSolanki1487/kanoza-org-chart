<script setup lang="ts">
import { reportBrokenImage } from 'kanoza-orgchart-core';
import { onMounted, ref } from 'vue';

const props = defineProps<{ photo: string; initials: string }>();
/** The URL of a photo that could not be loaded. */
const emit = defineEmits<{ photoError: [url: string] }>();

const image = ref<HTMLImageElement>();

// A server-rendered image can fail before Vue listens.
onMounted(() => {
  const { photo } = props;
  if (image.value) reportBrokenImage(image.value, () => emit('photoError', photo));
});
</script>

<template>
  <span class="kanoza-avatar" aria-hidden="true">
    <img
      v-if="photo"
      ref="image"
      class="kanoza-avatar-image"
      :src="photo"
      alt=""
      @error="emit('photoError', photo)"
    />
    <template v-else>{{ initials }}</template>
  </span>
</template>
