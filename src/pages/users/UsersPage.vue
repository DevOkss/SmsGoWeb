<script setup>
import { onMounted, ref } from 'vue'
import { useAuthStore } from '../../stores/authStore'
import { useUserStore } from '../../stores/userStore'
import LoadingSpinner from '../../components/common/LoadingSpinner.vue'
import ErrorBanner from '../../components/common/ErrorBanner.vue'
import Pagination from '../../components/common/Pagination.vue'
import UserDetailDialog from '../../components/UserDetailDialog.vue'

const auth = useAuthStore()
const store = useUserStore()

const detailDialog = ref(null)
const searchInput = ref('')

function onRowClick(user) {
  detailDialog.value?.open(user)
}

let searchTimeout = null
function onSearchInput() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    store.setSearch(searchInput.value)
    store.fetchUsers()
  }, 300)
}

function onPageChange(p) {
  store.setPage(p)
  store.fetchUsers()
}

onMounted(() => {
  if (auth.user) store.fetchUsers()
});
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-bold">Users</h2>
        <p class="text-sm opacity-70">User inventory overview</p>
      </div>
    </div>

    <ErrorBanner v-if="store.error" :message="store.error" />

    <!-- Search -->
    <div class="flex gap-3">
      <input
        v-model="searchInput"
        type="text"
        placeholder="Search by name..."
        class="input input-bordered input-sm w-full sm:w-64"
        @input="onSearchInput"
      />
    </div>

    <div v-if="store.loading" class="py-6">
      <LoadingSpinner label="Loading users..." />
    </div>

    <div v-else>
      <!-- Mobile: list -->
      <div class="grid gap-3 md:hidden">
        <div v-if="store.users.length === 0" class="text-center opacity-70 py-4">No users found</div>

        <div
          v-for="u in store.users"
          :key="u.id"
          class="card bg-base-200/40 border border-secondary/20 cursor-pointer hover:border-primary/40 transition-colors"
          @click="onRowClick(u)"
        >
          <div class="card-body p-4">
            <div class="grid gap-2">
              <div>
                <div class="text-xs opacity-70">Name</div>
                <div class="text-sm font-medium">{{ u.full_name || '—' }}</div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <div class="text-xs opacity-70">Registered</div>
                  <div class="text-sm">{{ u.created_at ? new Date(u.created_at).toLocaleDateString() : '—' }}</div>
                </div>
                <div>
                  <div class="text-xs opacity-70">Assigned Keys</div>
                  <div class="text-sm">{{ u.assigned_keys_count }}</div>
                </div>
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
              <th>Name</th>
              <th>Registered</th>
              <th>Assigned Keys</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="u in store.users"
              :key="u.id"
              class="hover:bg-base-300/50 cursor-pointer"
              @click="onRowClick(u)"
            >
              <td class="text-sm font-medium">{{ u.full_name || '—' }}</td>
              <td class="text-sm">{{ u.created_at ? new Date(u.created_at).toLocaleDateString() : '—' }}</td>
              <td class="text-sm">{{ u.assigned_keys_count }}</td>
            </tr>
            <tr v-if="store.users.length === 0">
              <td colspan="3" class="text-center opacity-70">No users found</td>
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

  <UserDetailDialog ref="detailDialog" />
</template>
