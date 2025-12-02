// /stores/auth.js
import { defineStore } from 'pinia'
import { useRouter } from 'vue-router'

export const useAuthStore = defineStore('auth', {
    state: () => ({
        user: null,
        token: null,
        loading: false,
        errors: {}
    }),
    getters: {
        isAuthenticated: (state) => !!state.token
    },
    actions: {
        async login(username, password) {
            this.loading = true
            this.errors = {}
            try {
                const config = useRuntimeConfig()
                const response = await $fetch('/auth/login', {
                    baseURL: config.public.apiBase,
                    method: 'POST',
                    body: { username, password }
                })
                if (response && response.data && response.data.token) {
                    this.token = response.data.token
                    this.user = response.data.user

                    // Use cookies for SSR compatibility
                    const authToken = useCookie('auth_token', {
                        maxAge: 60 * 60 * 24 * 7, // 7 days
                        secure: true,
                        sameSite: 'lax'
                    })
                    const authUser = useCookie('auth_user', {
                        maxAge: 60 * 60 * 24 * 7,
                        secure: true,
                        sameSite: 'lax'
                    })

                    authToken.value = this.token
                    authUser.value = JSON.stringify(this.user)

                    return true
                } else {
                    throw new Error('Unexpected response')
                }
            } catch (error) {
                if (error?.data?.errors) {
                    this.errors = error.data.errors
                } else {
                    this.errors = { general: [error?.data?.message || 'Login failed.'] }
                }
                return false
            } finally {
                this.loading = false
            }
        },
        logout() {
            this.user = null
            this.token = null
            this.errors = {}

            const authToken = useCookie('auth_token')
            const authUser = useCookie('auth_user')
            authToken.value = null
            authUser.value = null

            return navigateTo('/login')
        },
        initializeAuth() {
            // This works on both server and client
            const authToken = useCookie('auth_token')
            const authUser = useCookie('auth_user')

            if (authToken.value && authUser.value) {
                this.token = authToken.value
                try {
                    this.user = typeof authUser.value === 'string'
                        ? JSON.parse(authUser.value)
                        : authUser.value
                } catch (e) {
                    // If parsing fails, clear invalid data
                    authToken.value = null
                    authUser.value = null
                }
            }
        }
    }
})