import { useAuthStore } from '@/stores/auth'
import { FetchError } from 'ofetch'

export const useApi = () => {
  const config = useRuntimeConfig()
  const auth = useAuthStore()

  const fetchApi = async (url, options = {}) => {
    try {
      return await $fetch(url, {
        baseURL: config.public.apiBase,
        headers: {
          Authorization: auth.token ? `Bearer ${auth.token}` : undefined,
          ...options.headers
        },
        ...options
      })
    } catch (error) {
      if (error?.response?.status === 401 || error?.status === 401) {
        console.error('401 Unauthorized: Token expired or invalid')
        auth.logout()
        await navigateTo('/login')
      }
      throw error
    }
  }

  return { fetchApi }
}
