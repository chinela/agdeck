// composables/useOnlineStatus.js

import { ref, onMounted, onUnmounted } from 'vue'

export const useOnlineStatus = () => {
    const isOnline = ref(true)
    const wasOffline = ref(false)
    let recheckInterval = null

    const updateOnlineStatus = () => {
        const previousStatus = isOnline.value
        isOnline.value = navigator.onLine

        // Track if we just came back online
        if (!previousStatus && isOnline.value) {
            wasOffline.value = true
            console.log('🟢 Back online')

            // Stop rechecking when back online
            if (recheckInterval) {
                clearInterval(recheckInterval)
                recheckInterval = null
            }

            // Reset the flag after a short delay
            setTimeout(() => {
                wasOffline.value = false
            }, 3000)
        }

        if (previousStatus && !isOnline.value) {
            console.log('🔴 Went offline')
            
            // Start periodic rechecking when offline
            if (!recheckInterval) {
                recheckInterval = setInterval(() => {
                    console.log('🔄 Checking connection...')
                    updateOnlineStatus()
                }, 30000) // Check every 30 seconds
            }
        }
    }

    onMounted(() => {
        // Set initial status
        isOnline.value = navigator.onLine

        // Listen for online/offline events
        window.addEventListener('online', updateOnlineStatus)
        window.addEventListener('offline', updateOnlineStatus)
    })

    onUnmounted(() => {
        window.removeEventListener('online', updateOnlineStatus)
        window.removeEventListener('offline', updateOnlineStatus)
        
        // Clear interval on unmount
        if (recheckInterval) {
            clearInterval(recheckInterval)
        }
    })

    return {
        isOnline,
        wasOffline
    }
}