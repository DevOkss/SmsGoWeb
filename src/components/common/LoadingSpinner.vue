<template>
  <div class="flex items-center gap-2" role="status" aria-live="polite">
    <span class="loading loading-spinner loading-md text-primary"></span>
    <span v-if="label" class="text-sm opacity-80">{{ label }}</span>
  </div>
</template>

<script setup>
defineProps({
  label: {
    type: String,
    default: '',
  },
})
</script>

