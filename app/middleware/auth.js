// /middleware/auth.js
import { useAuthStore } from '@/stores/auth'

export default defineNuxtRouteMiddleware((to) => {
    const auth = useAuthStore()
    
    if (!auth.isAuthenticated) {
        const redirect = encodeURIComponent(to.fullPath)
        return navigateTo(`/login?redirect=${redirect}`)
    }
})