<template>
  <dialog ref="dialogRef" class="modal">
    <div class="modal-box max-w-2xl">
      <h3 class="font-bold text-lg">
        {{ user?.full_name || 'User Details' }}
      </h3>
      <p v-if="user?.user_email" class="text-sm opacity-70 mt-1">{{ user.user_email }}</p>

      <div class="divider" />

      <div v-if="detailLoading" class="py-6">
        <LoadingSpinner label="Loading keys..." />
      </div>

      <div v-else-if="userKeys.length === 0" class="py-6">
        <EmptyState title="No assigned keys" subtitle="This user has no license keys assigned." />
      </div>

      <div v-else class="overflow-x-auto">
        <table class="table table-sm">
          <thead>
            <tr>
              <th>Key Code</th>
              <th>Activated</th>
              <th>Expires</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="k in userKeys" :key="k.id">
              <td class="font-mono text-sm">{{ k.key_code }}</td>
              <td class="text-sm">{{ formatDate(k.activated_at) }}</td>
              <td class="text-sm">{{ formatDate(k.expires_at) }}</td>
              <td class="text-sm">
                <span v-if="isExpired(k.expires_at)" class="badge badge-warning badge-sm">Expired</span>
                <span v-else class="badge badge-success badge-sm">Active</span>
              </td>
              <td>
                <div class="flex gap-1">
                  <button
                    class="btn btn-xs btn-error"
                    :disabled="actionLoading"
                    @click="handleUnbind(k)"
                  >
                    Unbind
                  </button>
                  <button
                    class="btn btn-xs btn-info"
                    :disabled="actionLoading"
                    @click="openRenew(k)"
                  >
                    Renew
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="modal-action">
        <button class="btn btn-ghost" @click="close">Close</button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button>close</button>
    </form>
  </dialog>

  <ConfirmDialog
    ref="confirmRef"
    title="Unbind Key"
    message="This will remove the user assignment and all activation records for this key. Continue?"
    confirm-text="Unbind"
    :loading="actionLoading"
    @confirm="confirmUnbind"
  />

  <dialog ref="renewDialogRef" class="modal">
    <div class="modal-box">
      <h3 class="font-bold text-lg">Renew Key</h3>
      <p class="text-sm opacity-70 mt-1">Key: <span class="font-mono">{{ renewTarget?.key_code }}</span></p>
      <div class="form-control mt-4">
        <label class="label">
          <span class="label-text">New Expiration Date</span>
        </label>
        <input
          v-model="renewDate"
          type="datetime-local"
          class="input input-bordered w-full"
        />
      </div>
      <div class="modal-action gap-2">
        <button class="btn btn-ghost" @click="closeRenew" :disabled="actionLoading">Cancel</button>
        <button class="btn btn-primary" @click="confirmRenew" :disabled="actionLoading || !renewDate">
          <span v-if="actionLoading" class="loading loading-spinner loading-sm"></span>
          <span v-else>Renew</span>
        </button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button>close</button>
    </form>
  </dialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useUserStore } from '../stores/userStore'
import ConfirmDialog from './common/ConfirmDialog.vue'
import LoadingSpinner from './common/LoadingSpinner.vue'
import EmptyState from './common/EmptyState.vue'

const store = useUserStore()

const dialogRef = ref(null)
const confirmRef = ref(null)
const renewDialogRef = ref(null)
const renewTarget = ref(null)
const renewDate = ref('')
const actionLoading = ref(false)

const user = computed(() => store.selectedUser)
const userKeys = computed(() => store.selectedUserKeys)
const detailLoading = computed(() => store.detailLoading)

function open(u) {
  store.openDetail(u)
  dialogRef.value?.showModal()
}

function close() {
  store.closeDetail()
  dialogRef.value?.close()
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString()
}

function isExpired(expiresAt) {
  if (!expiresAt) return false
  return new Date(expiresAt) < new Date()
}

let unbindTarget = null

function handleUnbind(key) {
  
  unbindTarget = key
  //console.log('Unbind target set to:', unbindTarget)
  confirmRef.value?.open()
}

async function confirmUnbind() {
  if (!unbindTarget) return
  actionLoading.value = true
  try {
    await store.unbindKey(unbindTarget.access_key_id)
  } catch (e) {
    // error handled by store
  } finally {
    actionLoading.value = false
    unbindTarget = null
  }
}

function openRenew(key) {
  renewTarget.value = key
  const next = new Date()
  next.setFullYear(next.getFullYear() + 1)
  renewDate.value = next.toISOString().slice(0, 16)
  renewDialogRef.value?.showModal()
}

function closeRenew() {
  renewTarget.value = null
  renewDate.value = ''
  renewDialogRef.value?.close()
}

async function confirmRenew() {
  if (!renewTarget.value || !renewDate.value) return
  actionLoading.value = true
  try {
    const exp = new Date(renewDate.value).toISOString()
    await store.renewKey(renewTarget.value.id, exp)
    closeRenew()
  } catch (e) {
    // error handled by store
  } finally {
    actionLoading.value = false
  }
}

defineExpose({ open })
</script>
