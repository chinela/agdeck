// plugins/api-interceptor.ts
export default defineNuxtPlugin((nuxtApp) => {
  const auth = useAuthStore()

  // Hook into Nuxt's fetch lifecycle
  nuxtApp.hook('app:created', () => {
    const originalFetch = globalThis.$fetch

    globalThis.$fetch = ((url: any, options: any = {}) => {
      return originalFetch(url, {
        ...options,
        async onResponseError({ response }: any) {
          // Call original handler if exists
          if (options.onResponseError) {
            await options.onResponseError({ response })
          }

          // Handle 401
          if (response.status === 401) {
            console.error('401 Unauthorized: Token expired or invalid')
            
            // Clear auth state
            if (auth.logout) {
              auth.logout()
            }
            
            // Redirect to login
            await navigateTo('/login')
          }
        }
      })
    }) as typeof originalFetch
  })
})

// Alternative approach using useFetch configuration
// Add this to your nuxt.config.ts instead:
/*
export default defineNuxtConfig({
  $fetch: {
    onResponseError({ response }) {
      if (response.status === 401) {
        const auth = useAuthStore()
        console.error('401 Unauthorized')
        auth.logout()
        navigateTo('/login')
      }
    }
  }
})
*/