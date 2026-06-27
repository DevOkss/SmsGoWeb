<script setup>
import { onMounted, ref } from 'vue'
import { useAuthStore } from '../../stores/authStore'
import { dashboardService } from '../../services/dashboardService'
import LoadingSpinner from '../../components/common/LoadingSpinner.vue'
import ErrorBanner from '../../components/common/ErrorBanner.vue'

const auth = useAuthStore()

const loading = ref(false)
const error = ref('')
const stats = ref(null)
const recentRegistrations = ref([])
const recentActivations = ref([])

async function load() {
  if (!auth.user) return

  loading.value = true
  error.value = ''
  try {
    const data = await dashboardService.fetchDashboardStats()
    stats.value = data.stats
    recentRegistrations.value = data.recent_registrations || []
    recentActivations.value = data.recent_activations || []
  } catch (e) {
    error.value = e?.message || 'Failed to load dashboard data'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-bold">Dashboard</h2>
        <p class="text-sm opacity-70">Overview of users, keys and activations</p>
      </div>
    </div>

    <ErrorBanner v-if="error" :message="error" />

    <div v-if="loading" class="py-8">
      <LoadingSpinner label="Loading dashboard..." />
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="stat bg-base-200/60 border border-secondary/20">
        <div class="stat-title">Total Users</div>
        <div class="stat-value">{{ stats?.total_users ?? '—' }}</div>
      </div>
      <div class="stat bg-base-200/60 border border-secondary/20">
        <div class="stat-title">Total Keys</div>
        <div class="stat-value">{{ stats?.total_keys ?? '—' }}</div>
        <div class="stat-desc">
          Available: {{ stats?.available_keys ?? '—' }} |
          Bound: {{ stats?.bound_keys ?? '—' }}
        </div>
      </div>
      <div class="stat bg-base-200/60 border border-secondary/20">
        <div class="stat-title">Activated Devices</div>
        <div class="stat-value">{{ stats?.total_devices ?? '—' }}</div>
        <div class="stat-desc">Distinct device fingerprints</div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div class="card bg-base-200/60 border border-secondary/20">
        <div class="card-body">
          <h3 class="card-title text-sm">Recent Registrations</h3>
          <div class="mt-2 space-y-2">
            <div v-for="p in recentRegistrations" :key="p.id" class="text-sm flex items-center justify-between">
              <span class="truncate">{{ p.full_name || p.id.slice(0, 8) }}</span>
              <span class="opacity-60">{{ p.created_at ? new Date(p.created_at).toLocaleDateString() : '' }}</span>
            </div>
            <div v-if="recentRegistrations.length === 0" class="text-sm opacity-70">No data</div>
          </div>
        </div>
      </div>

      <div class="card bg-base-200/60 border border-secondary/20">
        <div class="card-body">
          <h3 class="card-title text-sm">Recent Activations</h3>
          <div class="mt-2 space-y-2">
            <div v-for="a in recentActivations" :key="a.access_key_id + a.activated_at" class="text-sm flex items-center justify-between">
              <span class="truncate font-mono">{{ a.key_code || a.access_key_id?.slice(0, 8) }}</span>
              <span class="opacity-60">{{ a.activated_at ? new Date(a.activated_at).toLocaleDateString() : '' }}</span>
            </div>
            <div v-if="recentActivations.length === 0" class="text-sm opacity-70">No data</div>
          </div>
        </div>
      </div>

      <div class="card bg-base-200/60 border border-secondary/20">
        <div class="card-body">
          <h3 class="card-title text-sm">Expired Licenses</h3>
          <div class="mt-2 text-sm opacity-80">
            Count: <span class="font-semibold">{{ stats?.expired_keys ?? '—' }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
