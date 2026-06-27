import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './assets/style.css'
import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/authStore'

const app = createApp(App)

const pinia = createPinia()
app.use(pinia)

// Initialize auth store before mounting so route guards behave correctly
const initApp = async () => {
    const auth = useAuthStore()
    try {
        await auth.init()
    } catch (e) {
        // ignore init errors; guards will treat as unauthenticated
    }
    auth.startAuthListener()

    app.use(router)
    app.mount('#app')
}

initApp()

