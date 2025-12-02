<template>
    <header
        class="sticky top-0 z-10 flex items-center justify-between bg-white border-b border-gray-200 px-4 py-3 backdrop-blur-sm dark:bg-gray-900 dark:border-gray-700">

        <!-- Back button -->
        <button v-if="uiStore.showBack" @click="route.back()"
            class="flex h-10 w-10 items-center justify-center text-gray-700 dark:text-gray-200">
            <svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                stroke-linejoin="round" viewBox="0 0 24 24">
                <polyline points="15 18 9 12 15 6" />
            </svg>
        </button>

        <!-- Title -->
        <h1 v-if="uiStore.title" class="text-lg font-bold text-gray-900 dark:text-gray-100">{{ uiStore.title }}</h1>

        <!-- Right icons -->
        <div class="flex items-center space-x-2 relative">

            <!-- Notification button -->
            <button @click="route.push('/dashboard/notifications')" class="relative flex h-10 w-10 items-center justify-center text-gray-700 dark:text-gray-200">
                <svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                    stroke-linejoin="round" viewBox="0 0 24 24">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
                <!-- Notification badge - only show if unread count > 0 -->
                <span v-if="notificationStore.unreadCount > 0"
                    class="absolute right-1.5 top-1.5 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-red-500"></span>
            </button>

            <!-- Dropdown button -->
            <button @click="uiStore.toggleDropdown"
                class="relative flex h-10 w-10 items-center justify-center text-gray-700 dark:text-gray-200">
                <svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
                    stroke-linejoin="round" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="1" />
                    <circle cx="12" cy="5" r="1" />
                    <circle cx="12" cy="19" r="1" />
                </svg>
            </button>

            <!-- Dropdown menu -->
            <DropdownMenu v-if="uiStore.isDropdownOpen" @close="uiStore.toggleDropdown()" />
        </div>
    </header>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'
import { useNotificationStore } from '~/stores/notifications'
import DropdownMenu from './DropdownMenu.vue'
import { useRouter } from 'vue-router'

const route = useRouter()
const uiStore = useUiStore()
const notificationStore = useNotificationStore()
</script>