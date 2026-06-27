<template>
  <div class="rounded-box border border-secondary/20 bg-base-200/40 p-6 text-center">
    <div v-if="title" class="font-semibold">{{ title }}</div>
    <div v-if="subtitle" class="mt-1 text-sm opacity-70">{{ subtitle }}</div>
    <div v-if="actions" class="mt-4 flex justify-center">{{ actions }}</div>
  </div>
</template>

<script setup>
const props = defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  actions: { type: [String, Object], default: null },
})
</script>

