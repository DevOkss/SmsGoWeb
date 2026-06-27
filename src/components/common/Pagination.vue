<template>
  <div v-if="totalPages > 1" class="flex items-center justify-between">
    <div class="text-sm opacity-70">
      Showing {{ from }}–{{ to }} of {{ total }}
    </div>
    <div class="join">
      <button
        class="join-item btn btn-sm"
        :disabled="page <= 1"
        @click="$emit('update:page', page - 1)"
      >
        «
      </button>
      <button
        v-for="p in visiblePages"
        :key="p"
        class="join-item btn btn-sm"
        :class="p === page ? 'btn-active' : ''"
        @click="$emit('update:page', p)"
      >
        {{ p }}
      </button>
      <button
        class="join-item btn btn-sm"
        :disabled="page >= totalPages"
        @click="$emit('update:page', page + 1)"
      >
        »
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  page: { type: Number, required: true },
  total: { type: Number, required: true },
  pageSize: { type: Number, required: true },
})

defineEmits(['update:page'])

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))

const from = computed(() => props.total === 0 ? 0 : (props.page - 1) * props.pageSize + 1)
const to = computed(() => Math.min(props.page * props.pageSize, props.total))

const visiblePages = computed(() => {
  const pages = []
  const tp = totalPages.value
  const current = props.page
  let start = Math.max(1, current - 2)
  let end = Math.min(tp, start + 4)
  start = Math.max(1, end - 4)
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
})
</script>
