// /plugins/auth.js
import { useAuthStore } from '@/stores/auth'

export default defineNuxtPlugin((nuxtApp) => {
    const auth = useAuthStore()
    auth.restoreSession()

    // Automatically attach token to all fetch requests
    nuxtApp.hook('app:beforeMount', () => {
        const token = auth.token
        if (token) {
            $fetch.create({
                onRequest({ options }) {
                    options.headers = options.headers || {}
                    options.headers.Authorization = `Bearer ${token}`
                }
            })
        }
    })
})
