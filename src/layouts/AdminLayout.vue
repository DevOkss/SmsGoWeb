<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

// Kept for link click handlers (close on navigation)
const mobileOpen = ref(false)

// Map drawer open/close to the checkbox state
function setDrawerOpen(open) {
  const el = document.getElementById('admin-drawer')
  if (el) {
    el.checked = open
  }

  mobileOpen.value = open
}


const pageTitle = computed(() => {
  const m = route.meta?.title
  return typeof m === 'string' ? m : 'Dashboard'
})

const adminName = computed(() => auth.profile?.full_name || auth.user?.email || 'Administrator')

function logout() {
  mobileOpen.value = false
  auth.logout().finally(() => {
    router.replace({ name: 'login' })
  })
}

const navItems = computed(() => {
  return [
    // Route names must match router/index.js
    { name: 'dashboard-home', label: 'Dashboard', path: '/' },
    { name: 'keys-home', label: 'Access Keys', path: '/keys' },
    { name: 'users-home', label: 'Users', path: '/users' },
    { name: 'licenses-home', label: 'License Management', path: '/licenses' },
  ]
});
</script>


<template>
  <div class="min-h-screen bg-base-100 text-base-content">
    <!-- Mobile drawer -->
    <div class="drawer lg:drawer-open">
      <!-- Use checkbox state only (no v-model) to avoid DaisyUI overlay/toggle desync -->
      <input id="admin-drawer" type="checkbox" class="drawer-toggle" />



      <div class="drawer-content flex flex-col">

        <!-- Top nav -->
        <div class="w-full navbar bg-base-200 border-b border-secondary/20">
          <div class="flex-none lg:hidden">
            <label for="admin-drawer" class="btn btn-ghost btn-square">

              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </label>
          </div>

          <div class="flex-1">
            <div class="flex items-center gap-3">
              <div class="avatar">
                <div class="w-9 rounded">
                  <img src="/images/icon.png" alt="SMSGo" />
                </div>
              </div>
              <div>
                <div class="text-sm opacity-70">SMSGo Administration</div>
                <div class="font-semibold">{{ pageTitle }}</div>
              </div>
            </div>
          </div>

          <div class="flex-none hidden md:block">
            <div class="text-sm opacity-80">{{ adminName }}</div>
          </div>
        </div>

        <!-- Main content -->
        <div class="p-4 md:p-6"> 
          <div class="max-w-7xl mx-auto w-full">
            <RouterView />
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="drawer-side">
        <!-- Close drawer by clicking overlay (no manual JS needed) -->
        <label for="admin-drawer" class="drawer-overlay lg:hidden"></label>


<aside class="menu p-4 w-72 min-h-full bg-base-200 border-r border-secondary/20 flex flex-col">



          <div class="flex items-center gap-3 px-2 py-2">

            <img src="/images/icon.png" alt="SMSGo" class="w-8 h-8" />
            <div>
              <div class="font-bold">SMSGo Admin</div>
              <div class="text-xs opacity-70">Access Control</div>
            </div>
          </div>

          <div class="divider my-2" />

          <ul class="menu flex-1">
            <li v-for="item in navItems" :key="item.path">
              <RouterLink
                :to="item.path"
                class="rounded-lg"
                :class="route.name === item.name ? 'bg-primary/20 text-primary' : ''"
                @click="setDrawerOpen(false)"
              >
                {{ item.label }}
              </RouterLink>
            </li>
          </ul>

          <div class="divider my-2" />

          <div class="text-xs opacity-70 px-2 py-2">
            Admin-only panel. All privileged actions require admin role.
          </div>

          <div class="mt-auto px-2 pb-2">
            <button
              type="button"
              class="btn btn-ghost w-full justify-start text-red-500"
              @click="logout"
            >
              Logout
            </button>
          </div>

        </aside>
      </div>
    </div>
  </div>
</template>

