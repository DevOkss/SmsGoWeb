import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authService } from '../services/authService'
import { supabase } from '../supabase/client'

export const useAuthStore = defineStore('auth', () => {
    const session = ref(null)
    const user = computed(() => session.value?.user ?? null)
    const profile = ref(null)

    const loading = ref(true)
    const error = ref(null)

    const isAdmin = ref(false)

    async function checkAdmin() {
        if (!user.value?.id) {
            isAdmin.value = false
            return
        }

        const uid = String(user.value.id).trim()
        const { data, error: err } = await supabase
            .from('admins')
            .select('id')
            .eq('id', uid)
            .maybeSingle()

        if (err) {
            isAdmin.value = false
            return
        }

        isAdmin.value = !!data
    }

    async function fetchProfile() {
        if (!user.value) {
            profile.value = null
            isAdmin.value = false
            return
        }

        const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.value.id)
            .maybeSingle()

        profile.value = data

        await checkAdmin()
    }

    async function init() {
        loading.value = true
        error.value = null
        try {
            const s = await authService.getSession()
            session.value = s
            await fetchProfile()
        } catch (e) {
            error.value = e
        } finally {
            loading.value = false
        }
    }

    async function login(email, password) {
        loading.value = true
        error.value = null
        try {
            await authService.loginWithPassword({ email, password })
            const s = await authService.getSession()
            session.value = s
            await fetchProfile()
        } catch (e) {
            error.value = e
            throw e
        } finally {
            loading.value = false
        }
    }

    async function logout() {
        loading.value = true
        error.value = null
        try {
            await authService.logout()
            session.value = null
            profile.value = null
        } catch (e) {
            error.value = e
            throw e
        } finally {
            loading.value = false
        }
    }

    function startAuthListener() {
        return authService.onAuthStateChange(async ({ session: s }) => {
            session.value = s
            try {
                await fetchProfile()
            } catch (e) {
                // non-fatal
            }
        })
    }

    return {
        session,
        user,
        profile,
        loading,
        error,
        isAdmin,
        init,
        login,
        logout,
        startAuthListener,
    }
})
