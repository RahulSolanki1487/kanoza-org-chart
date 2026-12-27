<script setup lang="ts">
defineProps<{ photo: string; initials: string }>();
</script>

<template>
  <span class="kanoza-avatar" aria-hidden="true">
    <img v-if="photo" class="kanoza-avatar-image" :src="photo" alt="" />
    <template v-else>{{ initials }}</template>
  </span>
</template>
