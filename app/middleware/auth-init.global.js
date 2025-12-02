// /middleware/auth-init.global.js
import { useAuthStore } from '@/stores/auth'

export default defineNuxtRouteMiddleware(() => {
    const auth = useAuthStore()
    
    // Initialize auth state from cookies (works on both server and client)
    if (!auth.token) {
        auth.initializeAuth()
    }
})