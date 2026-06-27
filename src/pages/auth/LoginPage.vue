<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'
import { resolveRedirect } from '../../utils/redirect'

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const email = ref('');
const password = ref('');
const loading = ref(false);
const error = ref(null);

async function submit() {
  loading.value = true
  error.value = null
  try {
    await auth.login(email.value, password.value)

    // Ensure admin check completes before deciding where to go
    await auth.fetchProfile?.()

    if (!auth.isAdmin) {
      // If admin lookup fails, send back to login and show debug info in console
      await router.replace({ name: 'login' })
      return
    }

    const redirect = resolveRedirect(route)

    await router.replace(redirect ? redirect : { name: 'dashboard' })
  } catch (e) {
    error.value = e?.message ?? 'Login failed'
  } finally {
    loading.value = false
  }
}


onMounted(async () => {
  // ensure session is loaded before deciding
  await auth.init()
  auth.startAuthListener()

  if (auth.user && auth.isAdmin) {
    // Prefer query-based redirect; also supports redirect stored in history.state
    const redirect = resolveRedirect(route)
    await router.replace(redirect ? redirect : { name: 'dashboard' })

  }
});
</script>

<template>
  <div class="min-h-screen bg-base-100 flex items-center justify-center p-4">
    <div class="w-full max-w-md">
      <div class="card bg-base-200/60 shadow-xl border border-secondary/20">
        <div class="card-body p-6">
          <div class="flex items-center gap-4 mb-2">
            <img src="/images/icon.png" alt="SMSGo" class="w-10 h-10 rounded" />
            <div>
              <h1 class="card-title text-base-content">SMSGo Admin</h1>
              <p class="text-sm opacity-80">Sign in to manage licenses and users</p>
            </div>
          </div>

          <form class="space-y-6" @submit.prevent="submit">
            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Email</span>
              </div>
              <input
                v-model="email"
                type="email"
                class="input input-bordered outline-none w-full py-3 placeholder-gray-500"
                placeholder="Enter Email"
                autocomplete="email"
                required
              />
            </label>

            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Password</span>
              </div>
              <input
                v-model="password"
                type="password"
                class="input input-bordered outline-none w-full py-3 placeholder-gray-500"
                placeholder="Enter Password"
                autocomplete="current-password"
                required
              />
            </label>

            <div v-if="error" class="alert alert-error mt-2">
              <span>{{ error }}</span>
            </div>

            <button class="my-2 btn bg-green-500 hover:bg-green-600 text-white w-full" type="submit" :disabled="loading">
              <span v-if="loading" class="loading loading-spinner"></span>
              <span v-else>Login</span>
            </button>

            <p class="text-xs opacity-70">
              By continuing, you confirm you are an authorized administrator.
            </p>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

