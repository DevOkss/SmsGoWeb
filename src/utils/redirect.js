export function readHistoryRedirect() {
    try {
        const s = window.history.state
        if (s && typeof s === 'object' && s.redirect) {
            const redirect = s.redirect
            const newState = { ...s }
            delete newState.redirect
            window.history.replaceState(newState, document.title, window.location.href)
            return redirect
        }
    } catch (e) {
        // ignore
    }

    return null
}

export function getQueryRedirect(route) {
    const q = route?.query?.redirect
    return q && typeof q === 'string' ? q : null
}

export function resolveRedirect(route) {
    return readHistoryRedirect() || getQueryRedirect(route)
}

export function loginRouteWithRedirect(toPath) {
    return { name: 'login', state: { redirect: toPath } }
}
