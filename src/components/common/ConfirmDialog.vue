<template>
  <dialog ref="dialog" class="modal">
    <div class="modal-box">
      <h3 class="font-bold text-lg">{{ title }}</h3>
      <p v-if="message" class="py-4 text-sm opacity-80">{{ message }}</p>
      <div class="modal-action gap-2">
        <button class="btn btn-ghost" @click="onCancel" :disabled="loading">
          Cancel
        </button>
        <button class="btn btn-primary" @click="onConfirm" :disabled="loading">
          <span v-if="loading" class="loading loading-spinner loading-sm"></span>
          <span v-else>{{ confirmText }}</span>
        </button>
      </div>
    </div>
  </dialog>
</template>

<script setup>
import { ref, onBeforeUnmount } from 'vue'

const props = defineProps({
  title: { type: String, default: 'Confirm' },
  message: { type: String, default: '' },
  confirmText: { type: String, default: 'Confirm' },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['confirm', 'cancel'])

const dialog = ref(null)
let resolvePromise

function open() {
  dialog.value?.showModal()
  return new Promise((resolve) => {
    resolvePromise = resolve
  })
}

function close() {
  dialog.value?.close()
}

function onCancel() {
  emit('cancel')
  close()
  resolvePromise?.({ ok: false })
  resolvePromise = undefined
}

function onConfirm() {
  emit('confirm')
  close()
  resolvePromise?.({ ok: true })
  resolvePromise = undefined
}

defineExpose({ open })

onBeforeUnmount(() => {
  resolvePromise = undefined
})
</script>

