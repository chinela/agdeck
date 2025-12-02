<template>
    <div>
        <!-- Header with Mark All as Read -->
        <div v-if="notificationStore.notifications.length > 0 && notificationStore.unreadCount > 0"
            class="flex items-center justify-between bg-white dark:bg-gray-900 p-4 border-b border-border-light dark:border-border-dark">
            <p class="text-sm text-subtle-light dark:text-subtle-dark">
                {{ notificationStore.unreadCount }} unread notification{{ notificationStore.unreadCount !== 1 ? 's' : ''
                }}
            </p>
            <button @click="handleMarkAllAsRead"
                class="text-sm font-medium text-primary hover:text-primary/80 transition-colors">
                Mark all as read
            </button>
        </div>

        <!-- Loading State -->
        <div v-if="notificationStore.isLoading" class="flex items-center justify-center py-12">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>

        <!-- Notifications List -->
        <div v-else-if="notificationStore.notifications.length > 0"
            class="divide-y divide-border-light dark:divide-border-dark">
            <div v-for="notification in notificationStore.notifications" :key="notification.id"
                @click="handleNotificationClick(notification)" :class="[
                    'flex items-start gap-4 p-4 cursor-pointer transition-colors',
                    notification.read_at
                        ? 'bg-white dark:bg-gray-900'
                        : 'bg-blue-50 dark:bg-blue-900/20'
                ]">
                <div
                    class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <span class="material-symbols-outlined">{{ getIcon(notification.type) }}</span>
                </div>
                <div class="flex-1 min-w-0">
                    <p class="font-semibold text-content-light dark:text-content-dark">
                        {{ notification.title }}
                    </p>
                    <p class="text-sm text-subtle-light dark:text-subtle-dark mt-1">
                        {{ notification.message }}
                    </p>
                </div>
                <div class="flex flex-col items-end gap-2 flex-shrink-0">
                    <p class="text-xs text-subtle-light dark:text-subtle-dark">
                        {{ formatTime(notification.created_at) }}
                    </p>
                    <span v-if="!notification.read_at" class="h-2 w-2 rounded-full bg-primary"></span>
                </div>
            </div>
        </div>

        <!-- Empty State -->
        <div v-else class="w-full max-w-xs mx-auto text-center mt-12">
            <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" class="mx-auto">
                <path
                    d="M37.5,-51.7C51.5,-45.3,67.6,-36.5,75,-23C82.5,-9.5,81.4,8.8,75.4,24.3C69.4,39.9,58.7,52.8,45.2,61.4C31.8,70,15.9,74.4,-1.8,76.5C-19.4,78.6,-38.9,78.4,-51.9,69.5C-64.9,60.6,-71.5,43,-75.3,25.9C-79.1,8.7,-80,-8,-73.5,-21.7C-67.1,-35.3,-53.4,-46,-39.7,-52.6C-26,-59.2,-13,-61.6,-0.1,-61.5C12.9,-61.3,25.7,-58.1,37.5,-51.7Z"
                    fill="currentColor" class="text-primary" opacity="0.1" transform="translate(100 100)" />
                <foreignObject height="120" width="120" x="40" y="40">
                    <div class="flex items-center justify-center h-full">
                        <svg class="text-primary" width="72" height="72" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                            xmlns="http://www.w3.org/2000/svg">
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                        </svg>
                    </div>
                </foreignObject>
            </svg>

            <div class="mt-6">
                <h2 class="text-xl font-semibold text-foreground-light dark:text-foreground-dark">
                    No new notifications
                </h2>
                <p class="mt-2 text-sm text-foreground-secondary-light dark:text-foreground-secondary-dark">
                    You're all caught up! Check back later for updates.
                </p>
            </div>
        </div>
    </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'
import { useNotificationStore } from '~/stores/notifications'

const uiStore = useUiStore()
const notificationStore = useNotificationStore()

uiStore.setActiveMenu('notification')
uiStore.setTitle('Notifications')
uiStore.setShowBack(false)

definePageMeta({ middleware: ['auth'] })

onMounted(() => {
  // Force refresh when user specifically visits notifications page
  notificationStore.forceRefresh()
})

const handleNotificationClick = async (notification) => {
    if (!notification.read_at) {
        await notificationStore.markAsRead(notification.id)
    }

    // Optional: Navigate to related page if notification has a link
    // if (notification.link) {
    //     navigateTo(notification.link)
    // }
}

const handleMarkAllAsRead = async () => {
    await notificationStore.markAllAsRead()
}

const getIcon = (type) => {
    const icons = {
        task: 'task_alt',
        weather: 'wb_sunny',
        maintenance: 'build',
        report: 'description',
        market: 'trending_up',
        default: 'notifications'
    }
    return icons[type] || icons.default
}

const formatTime = (timestamp) => {
    const now = new Date()
    const time = new Date(timestamp)
    const diff = Math.floor((now - time) / 1000) // difference in seconds

    if (diff < 60) return 'Just now'
    if (diff < 3600) return `${Math.floor(diff / 60)}m`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`
    if (diff < 604800) return `${Math.floor(diff / 86400)}d`

    return time.toLocaleDateString()
}
</script>