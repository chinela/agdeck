// /middleware/root-redirect.js
import { useAuthStore } from '@/stores/auth'

export default defineNuxtRouteMiddleware(() => {
    const auth = useAuthStore()
    
    // Auth is already initialized by auth-init.global.js
    if (auth.isAuthenticated) {
        return navigateTo('/dashboard')
    }
    
    return navigateTo('/login')
})