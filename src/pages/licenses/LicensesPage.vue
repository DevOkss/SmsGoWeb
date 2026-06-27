<script setup>
import { onMounted, ref } from 'vue'
import { useAuthStore } from '../../stores/authStore'
import { useLicenseStore } from '../../stores/licenseStore'
import LoadingSpinner from '../../components/common/LoadingSpinner.vue'
import ErrorBanner from '../../components/common/ErrorBanner.vue'
import Pagination from '../../components/common/Pagination.vue'

const auth = useAuthStore()
const store = useLicenseStore()

const searchInput = ref('')
const filters = ['all', 'active', 'expired']

function statusLabel(l) {
  if (!l.expires_at) return 'Active'
  return new Date(l.expires_at) > new Date() ? 'Active' : 'Expired'
}

function statusClass(l) {
  return statusLabel(l) === 'Active' ? 'badge-success' : 'badge-warning'
}

let searchTimeout = null
function onSearchInput() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    store.setSearch(searchInput.value)
    store.fetchLicenses()
  }, 300)
}

function onFilterChange(f) {
  store.setFilter(f)
  store.fetchLicenses()
}

function onPageChange(p) {
  store.setPage(p)
  store.fetchLicenses()
}

onMounted(() => {
  if (auth.user) store.fetchLicenses()
})
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-bold">License Management</h2>
        <p class="text-sm opacity-70">Active activations overview</p>
      </div>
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
      <LoadingSpinner label="Loading licenses..." />
    </div>

    <div v-else>
      <!-- Mobile: list -->
      <div class="grid gap-3 md:hidden">
        <div v-if="store.licenses.length === 0" class="text-center opacity-70 py-4">No license activations found</div>

        <div v-for="l in store.licenses" :key="l.id" class="card bg-base-200/40 border border-secondary/20">
          <div class="card-body p-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <div class="text-xs opacity-70">User</div>
                <div class="text-sm font-medium">{{ l.user_name }}</div>
                <div class="text-xs opacity-60">{{ l.user_email }}</div>
              </div>
              <span class="badge badge-sm" :class="statusClass(l)">{{ statusLabel(l) }}</span>
            </div>

            <div class="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div>
                <div class="text-xs opacity-70">Key Code</div>
                <div class="font-mono">{{ l.key_code }}</div>
              </div>
              <div>
                <div class="text-xs opacity-70">Expires</div>
                <div>{{ l.expires_at ? new Date(l.expires_at).toLocaleDateString() : '—' }}</div>
              </div>
              <div class="col-span-2">
                <div class="text-xs opacity-70">Device</div>
                <div class="font-mono text-xs truncate">{{ l.device_fingerprint }}</div>
              </div>
              <div>
                <div class="text-xs opacity-70">Activated</div>
                <div>{{ l.activated_at ? new Date(l.activated_at).toLocaleDateString() : '—' }}</div>
              </div>
              <div>
                <div class="text-xs opacity-70">Last Seen</div>
                <div>{{ l.last_seen_at ? new Date(l.last_seen_at).toLocaleDateString() : '—' }}</div>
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
              <th>User</th>
              <th>Email</th>
              <th>Key Code</th>
              <th>Device</th>
              <th>Activated</th>
              <th>Last Seen</th>
              <th>Expires</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="l in store.licenses" :key="l.id">
              <td class="text-sm">{{ l.user_name }}</td>
              <td class="text-sm opacity-80">{{ l.user_email }}</td>
              <td class="font-mono text-sm">{{ l.key_code }}</td>
              <td class="font-mono text-xs truncate max-w-[180px]">{{ l.device_fingerprint }}</td>
              <td class="text-sm">{{ l.activated_at ? new Date(l.activated_at).toLocaleDateString() : '—' }}</td>
              <td class="text-sm">{{ l.last_seen_at ? new Date(l.last_seen_at).toLocaleDateString() : '—' }}</td>
              <td class="text-sm">{{ l.expires_at ? new Date(l.expires_at).toLocaleDateString() : '—' }}</td>
              <td><span class="badge badge-sm" :class="statusClass(l)">{{ statusLabel(l) }}</span></td>
            </tr>
            <tr v-if="store.licenses.length === 0">
              <td colspan="8" class="text-center opacity-70">No license activations found</td>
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
</template>
