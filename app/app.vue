<template>
  <!-- Global wrapper with font and theme -->
  <div
    class="font-display bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark min-h-screen">
    <NuxtLayout>
      <NuxtPage />
      <SwUpdateButton />
    </NuxtLayout>
  </div>
</template>

<script setup>
import { useNotificationStore } from '~/stores/notifications'
import { useTaskStore } from '~/stores/taskStore'
import { useSyncQueueStore } from '~/stores/syncQueue'
import { useAuthStore } from '~/stores/auth'

const authStore = useAuthStore()
const notificationStore = useNotificationStore()
const taskStore = useTaskStore()
const syncQueue = useSyncQueueStore()
const { isOnline, wasOffline } = useOnlineStatus()
const $toast = useToast()

useHead({
  title: 'AgDeck',
  meta: [
    { name: 'theme-color', content: '#845ADF' },
    { name: 'mobile-web-app-capable', content: 'yes' },
    { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
    { name: 'apple-mobile-web-app-title', content: 'AgDeck' },
  ],
  link: [
    { rel: 'manifest', href: '/manifest.webmanifest' },
    { rel: 'apple-touch-icon', href: '/icons/icon-192x192.png' },
    { rel: 'icon', href: '/icons/icon-192x192.png', type: 'image/png' },
  ],
})

let lastOfflineToastTime = 0
let offlineToastShowing = false

const offlineToastDetails = {
  title: 'Offline',
  message: 'You are offline. Checking connection...',
  type: 'error'
}

// Watch for sync queue completion to show success message
watch(() => syncQueue.pendingCount, (newCount, oldCount) => {
  if (oldCount > 0 && newCount === 0 && !syncQueue.hasPendingOperations) {
    console.log('✅ All queued records synced successfully')
    $toast.success({
      title: 'Sync Complete',
      message: 'All local records have been synced!',
      timeout: 3000,
      position: "topCenter"
    })
  }
})

watch(
  [() => isOnline.value, () => wasOffline.value],
  ([online, justCameOnline]) => {

    if (!online) {
      console.log("OFFLINE")

      const now = Date.now()
      const timeSinceLastToast = now - lastOfflineToastTime

      if (!offlineToastShowing || timeSinceLastToast > 120000) {

        if (offlineToastShowing) {
          $toast.hideToast(
            offlineToastDetails.title,
            offlineToastDetails.message,
            offlineToastDetails.type
          )
        }

        $toast.error({
          title: offlineToastDetails.title,
          message: 'You are offline. Checking connection...',
          timeout: 0,
          position: "topCenter"
        })

        offlineToastShowing = true
        notificationStore.setOfflineToastId('offline')
        lastOfflineToastTime = now
      }

      // Sync offline status to all stores
      notificationStore.setOnlineStatus(false)
      taskStore.setOfflineStatus(true)
      syncQueue.setOfflineStatus(true)
    }

    else {
      console.log("BACK ONLINE")

      if (offlineToastShowing) {
        $toast.hideToast(
          offlineToastDetails.title,
          offlineToastDetails.message,
          offlineToastDetails.type
        )

        offlineToastShowing = false
        notificationStore.setOfflineToastId(null)
      }

      lastOfflineToastTime = 0

      if (justCameOnline) {
        console.log("SHOWING BACK ONLINE TOAST")

        setTimeout(() => {
          $toast.success({
            title: 'Online',
            message: syncQueue.hasPendingOperations
              ? 'Connection restored! Syncing records...'
              : 'Connection restored!',
            timeout: 3000,
            position: "topCenter"
          })
        }, 100)

        // Refresh data and process sync queue
        notificationStore.fetchNotifications(true)

        if (syncQueue.hasPendingOperations) {
          console.log('🔄 Processing sync queue with', syncQueue.pendingCount, 'operations')
          syncQueue.processQueue()
        }
      }

      // Sync online status to all stores
      notificationStore.setOnlineStatus(true)
      taskStore.setOfflineStatus(false)
      syncQueue.setOfflineStatus(false)
    }
  },
  { immediate: true }
)

watch(() => authStore.isAuthenticated, (isAuth) => {
  if (isAuth) {
    console.log('User authenticated, starting notification polling')
    notificationStore.startPolling()
  } else {
    console.log('User logged out, stopping notification polling')
    notificationStore.stopPolling()
  }
})

// Initialize stores with correct online status and load sync queue
onMounted(() => {
  const initialOnlineStatus = navigator.onLine

  // Initialize all stores with correct online status
  taskStore.setOfflineStatus(!initialOnlineStatus)
  notificationStore.setOnlineStatus(initialOnlineStatus)
  syncQueue.setOfflineStatus(!initialOnlineStatus)

  // Load any pending operations from localStorage
  syncQueue.loadQueueFromStorage()

  // Log queue status on startup
  if (syncQueue.hasPendingOperations) {
    console.log(`📦 Found ${syncQueue.pendingCount} pending record operations on app start`)

    // If we're online on startup, process the queue immediately
    if (initialOnlineStatus) {
      console.log('🔄 Processing pending records on app start')
      syncQueue.processQueue()
    }
  }
})

onBeforeUnmount(() => {
  notificationStore.stopPolling()

  if (offlineToastShowing) {
    $toast.hideToast(
      offlineToastDetails.title,
      offlineToastDetails.message,
      offlineToastDetails.type
    )
  }
})
</script>

<style>
.page-enter-active,
.page-leave-active {
  transition: all 0.3s ease;
}

.page-enter-from {
  transform: translateX(100%);
  opacity: 0;
}

.page-leave-to {
  transform: translateX(-30%);
  opacity: 0;
}
</style>