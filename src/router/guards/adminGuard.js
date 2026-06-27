import { useAuthStore } from '../../stores/authStore'
import { loginRouteWithRedirect } from '../../utils/redirect'

export async function adminGuard(to, from, next) {
    const auth = useAuthStore()

    // If auth store is still initializing, wait for it.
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
        // Not authenticated — pass redirect via history state (no visible query)
        next(loginRouteWithRedirect(to.fullPath))
        return
    }

    if (!auth.isAdmin) {
        // Authenticated but not admin — send to login
        // (their session exists, but they are not authorized)
        next(loginRouteWithRedirect(to.fullPath))
        return
    }


    next()
}

