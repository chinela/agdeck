// stores/notifications.js
import { defineStore } from 'pinia'

export const useNotificationStore = defineStore('notifications', {
    state: () => ({
        notifications: [],
        unreadCount: 0,
        isPolling: false,
        pollInterval: null,
        isOnline: true,
        offlineToastId: null,
        isLoading: false,
        lastFetchTime: null, // Track when we last fetched
        cacheDuration: 10 * 60 * 1000, // 10 minutes in milliseconds
    }),

    getters: {
        // Check if cache is stale
        shouldFetch: (state) => {
            if (!state.lastFetchTime) return true
            const now = Date.now()
            return (now - state.lastFetchTime) > state.cacheDuration
        }
    },

    actions: {
        setOnlineStatus(status) {
            this.isOnline = status
        },

        setOfflineToastId(id) {
            this.offlineToastId = id
        },
        async fetchNotifications(force = false) {
            // If not forced and cache is still valid, return cached data
            if (!force && !this.shouldFetch) {
                console.log('Using cached notifications')
                return
            }

            try {
                this.isLoading = true

                const { fetchApi } = useApi()

                const data = await fetchApi('/notifications')

                this.notifications = data.data.notifications
                this.unreadCount = data.data.unread_count
                this.lastFetchTime = Date.now() // Update last fetch time

            } catch (error) {
                console.error('Failed to fetch notifications:', error)
            } finally {
                this.isLoading = false
            }
        },

        // Force refresh regardless of cache (for notifications page)
        async forceRefresh() {
            console.log('Force refreshing notifications...')
            await this.fetchNotifications(true) // Pass true to force refresh
        },

        startPolling() {
            if (this.isPolling) return

            console.log('Starting notification polling...')
            this.isPolling = true

            // Initial fetch only if cache is stale
            if (this.shouldFetch) {
                this.fetchNotifications()
            }

            // Set up interval to check every minute
            this.pollInterval = setInterval(() => {
                // Only fetch if cache is stale
                if (this.shouldFetch) {
                    console.log('Cache stale, fetching notifications...')
                    this.fetchNotifications()
                } else {
                    console.log('Cache still fresh, skipping fetch')
                }
            }, 60000) // Check every 1 minute
        },

        stopPolling() {
            console.log('Stopping notification polling...')
            if (this.pollInterval) {
                clearInterval(this.pollInterval)
                this.pollInterval = null
                this.isPolling = false
            }
        },

        async markAsRead(notificationId) {
            try {
                const { fetchApi } = useApi()

                await fetchApi(`/notifications/${notificationId}/read`, {
                    method: 'POST',
                })

                const notification = this.notifications.find(n => n.id === notificationId)

                if (notification && !notification.read_at) {
                    notification.read_at = new Date().toISOString()
                    this.unreadCount = Math.max(0, this.unreadCount - 1)
                }

            } catch (error) {
                console.error('Failed to mark notification as read:', error)
            }
        },

        async markAllAsRead() {
            try {
                const { fetchApi } = useApi()

                await fetchApi('/notifications/mark-all-read', {
                    method: 'POST'
                })

                this.notifications.forEach(n => {
                    if (!n.read_at) {
                        n.read_at = new Date().toISOString()
                    }
                })

                this.unreadCount = 0

            } catch (error) {
                console.error('Failed to mark all as read:', error)
            }
        },
    }
})