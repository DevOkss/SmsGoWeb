import { createRouter, createWebHistory } from 'vue-router'
import { adminGuard } from './guards/adminGuard'
import { useAuthStore } from '../stores/authStore'


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('../pages/auth/LoginPage.vue'),
    },
    {
      path: '/',
      name: 'dashboard',
      component: () => import('../layouts/AdminLayout.vue'),
      beforeEnter: adminGuard,
      meta: { title: 'Dashboard' },
      children: [
        {
          path: '',
          name: 'dashboard-home',
          component: () => import('../pages/dashboard/DashboardPage.vue'),
        },
      ],
    },
    {
      path: '/keys',
      name: 'keys',
      component: () => import('../layouts/AdminLayout.vue'),
      beforeEnter: adminGuard,
      meta: { title: 'Access Keys' },
      children: [
        {
          path: '',
          name: 'keys-home',
          component: () => import('../pages/keys/KeysPage.vue'),
        },
      ],
    },
    {
      path: '/users',
      name: 'users',
      component: () => import('../layouts/AdminLayout.vue'),
      beforeEnter: adminGuard,
      meta: { title: 'Users' },
      children: [
        {
          path: '',
          name: 'users-home',
          component: () => import('../pages/users/UsersPage.vue'),
        },
      ],
    },
    {
      path: '/licenses',
      name: 'licenses',
      component: () => import('../layouts/AdminLayout.vue'),
      beforeEnter: adminGuard,
      meta: { title: 'License Management' },
      children: [
        {
          path: '',
          name: 'licenses-home',
          component: () => import('../pages/licenses/LicensesPage.vue'),
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  // Allow the login page
  if (to.name === 'login') return true

  // Ensure we know whether a session exists
  if (auth.loading) {
    await new Promise((resolve) => {
      const stop = auth.$subscribe(() => {
        if (!auth.loading) {
          stop()
          resolve()
        }
      })
    })
  }

  if (!auth.user) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  return true
})


export default router


