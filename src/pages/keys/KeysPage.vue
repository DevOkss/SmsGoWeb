<script setup>
import { onMounted, ref, watch } from 'vue'
import { useAuthStore } from '../../stores/authStore'
import { useKeyStore } from '../../stores/keyStore'
import LoadingSpinner from '../../components/common/LoadingSpinner.vue'
import ErrorBanner from '../../components/common/ErrorBanner.vue'
import Pagination from '../../components/common/Pagination.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'

const auth = useAuthStore()
const store = useKeyStore()

const confirmDialog = ref(null)
const deleteTarget = ref(null)
const searchInput = ref('')
const showCreateDialog = ref(false)
const newKeyExpires = ref('')
const createLoading = ref(false)

const filters = ['all', 'available', 'bound', 'expired']

function statusLabel(k) {
  if (k.is_active === false) return 'Revoked'
  if (k.user_id && k.expires_at && new Date(k.expires_at) > new Date()) return 'Bound'
  if (k.expires_at && new Date(k.expires_at) <= new Date()) return 'Expired'
  return 'Available'
}

function statusClass(k) {
  const s = statusLabel(k)
  if (s === 'Bound') return 'badge-success'
  if (s === 'Expired') return 'badge-warning'
  if (s === 'Revoked') return 'badge-error'
  return 'badge-ghost'
}

let searchTimeout = null
function onSearchInput() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    store.setSearch(searchInput.value)
    store.fetchKeys()
  }, 300)
}

function onFilterChange(f) {
  store.setFilter(f)
  store.fetchKeys()
}

function onPageChange(p) {
  store.setPage(p)
  store.fetchKeys()
}

function handleDelete(key) {
  deleteTarget.value = key
  confirmDialog.value?.open()
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  try {
    await store.deleteKey(deleteTarget.value.id)
  } catch (e) {
    // error handled by store
  }
  deleteTarget.value = null
}

function openCreate() {
  const next = new Date()
  next.setFullYear(next.getFullYear() + 1)
  newKeyExpires.value = next.toISOString().slice(0, 16)
  showCreateDialog.value = true
}

function closeCreate() {
  showCreateDialog.value = false
  newKeyExpires.value = ''
}

async function submitCreate() {
  if (!newKeyExpires.value) return
  createLoading.value = true
  try {
    await store.createKey({
      expiresAt: new Date(newKeyExpires.value).toISOString(),
    })
    closeCreate()
  } catch (e) {
    // error handled by store
  } finally {
    createLoading.value = false
  }
}

onMounted(() => {
  if (auth.user) store.fetchKeys()
})
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-2xl font-bold">Access Keys</h2>
        <p class="text-sm opacity-70">Key inventory overview</p>
      </div>
      <button class="btn btn-primary btn-sm" @click="openCreate">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Create Key
      </button>
    </div>

    <ErrorBanner v-if="store.error" :message="store.error" />

    <!-- Filters + Search -->
    <div class="flex flex-col sm:flex-row gap-3">
      <div class="join">
        <button
          v-for="f in filters"
          :key="f"
          class="join-item btn btn-sm"
          :class="store.filter === f ? 'btn-active' : ''"
          @click="onFilterChange(f)"
        >
          {{ f.charAt(0).toUpperCase() + f.slice(1) }}
        </button>
      </div>
      <input
        v-model="searchInput"
        type="text"
        placeholder="Search by key code..."
        class="input input-bordered input-sm w-full sm:w-64"
        @input="onSearchInput"
      />
    </div>

    <div v-if="store.loading" class="py-6">
      <LoadingSpinner label="Loading keys..." />
    </div>

    <div v-else>
      <!-- Mobile: list -->
      <div class="grid gap-3 md:hidden">
        <div v-if="store.keys.length === 0" class="text-center opacity-70 py-4">No keys found</div>

        <div v-for="k in store.keys" :key="k.id" class="card bg-base-200/40 border border-secondary/20">
          <div class="card-body p-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <div class="text-xs opacity-70">Access Key</div>
                <div class="font-mono">{{ k.key_code }}</div>
              </div>
              <div class="text-right">
                <span class="badge badge-sm" :class="statusClass(k)">{{ statusLabel(k) }}</span>
              </div>
            </div>

            <div class="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div>
                <div class="text-xs opacity-70">Created</div>
                <div>{{ k.created_at ? new Date(k.created_at).toLocaleDateString() : '—' }}</div>
              </div>
              <div>
                <div class="text-xs opacity-70">Activated</div>
                <div>{{ k.activated_at ? new Date(k.activated_at).toLocaleDateString() : '—' }}</div>
              </div>
              <div>
                <div class="text-xs opacity-70">Expires</div>
                <div>{{ k.expires_at ? new Date(k.expires_at).toLocaleDateString() : '—' }}</div>
              </div>
              <div class="flex justify-end">
                <button
                  v-if="!k.user_id"
                  class="btn btn-xs btn-error"
                  @click="handleDelete(k)"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Desktop: table -->
      <div class="hidden md:block overflow-x-auto">
        <table class="table table-zebra table-sm">
          <thead>
            <tr>
              <th>Key Code</th>
              <th>Created</th>
              <th>Status</th>
              <th>Activated</th>
              <th>Expires</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="k in store.keys" :key="k.id">
              <td class="font-mono text-sm">{{ k.key_code }}</td>
              <td class="text-sm">{{ k.created_at ? new Date(k.created_at).toLocaleDateString() : '—' }}</td>
              <td><span class="badge badge-sm" :class="statusClass(k)">{{ statusLabel(k) }}</span></td>
              <td class="text-sm">{{ k.activated_at ? new Date(k.activated_at).toLocaleDateString() : '—' }}</td>
              <td class="text-sm">{{ k.expires_at ? new Date(k.expires_at).toLocaleDateString() : '—' }}</td>
              <td>
                <button
                  v-if="!k.user_id"
                  class="btn btn-xs btn-error"
                  @click="handleDelete(k)"
                >
                  Delete
                </button>
              </td>
            </tr>
            <tr v-if="store.keys.length === 0">
              <td colspan="6" class="text-center opacity-70">No keys found</td>
            </tr>
          </tbody>
        </table>
      </div>

      <Pagination
        :page="store.page"
        :total="store.total"
        :page-size="store.pageSize"
        class="mt-4"
        @update:page="onPageChange"
      />
    </div>
  </div>

  <!-- Create Key Dialog -->
  <dialog :class="{ modal: true, 'modal-open': showCreateDialog }">
    <div class="modal-box">
      <h3 class="font-bold text-lg">Create Access Key</h3>
      <p class="text-sm opacity-70 mt-1">A unique key in format <span class="font-mono">SMSGO-XXXX-XXXX-XXXX</span> will be generated automatically.</p>
      <div class="space-y-4 mt-4">
        <label class="form-control w-full">
          <div class="label">
            <span class="label-text">Expiration Date</span>
          </div>
          <input
            v-model="newKeyExpires"
            type="datetime-local"
            class="input input-bordered w-full"
          />
        </label>
      </div>
      <div class="modal-action gap-2">
        <button class="btn btn-ghost" @click="closeCreate" :disabled="createLoading">Cancel</button>
        <button class="btn btn-primary" @click="submitCreate" :disabled="createLoading || !newKeyExpires">
          <span v-if="createLoading" class="loading loading-spinner loading-sm"></span>
          <span v-else>Create</span>
        </button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button @click="closeCreate">close</button>
    </form>
  </dialog>

  <ConfirmDialog
    ref="confirmDialog"
    title="Delete Key"
    :message="`Are you sure you want to delete key '${deleteTarget?.key_code}'? This action cannot be undone.`"
    confirm-text="Delete"
    @confirm="confirmDelete"
  />
</template>
