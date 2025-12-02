<template>
    <nav
        class="fixed bottom-0 left-0 right-0 bg-background-light/90 dark:bg-background-dark/90 backdrop-blur-sm top-shadow">
        <div class="flex justify-around items-end h-16 px-2">
            <!-- Left links -->
            <NuxtLink 
                v-for="link in leftLinks" 
                :key="link.name" 
                :to="link.href" 
                class="flex flex-col items-center gap-1 flex-1 pb-2"
                :class="activeMenu === link.name ? 'text-primary font-bold' : 'text-muted-light dark:text-muted-dark'">
                <span class="material-symbols-outlined text-[24px]">{{ link.icon }}</span>
                <span class="text-xs">{{ link.label }}</span>
            </NuxtLink>

            <!-- Right links -->
            <NuxtLink 
                v-for="link in rightLinks" 
                :key="link.name" 
                :to="link.href" 
                class="flex flex-col items-center gap-1 flex-1 pb-2"
                :class="activeMenu === link.name ? 'text-primary font-bold' : 'text-muted-light dark:text-muted-dark'">
                <span class="material-symbols-outlined text-[24px]">{{ link.icon }}</span>
                <span class="text-xs">{{ link.label }}</span>
            </NuxtLink>
        </div>
        <div class="safe-area-inset-bottom"></div>
    </nav>
</template>

<script setup>
import { useUiStore } from '@/stores/ui'
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const uiStore = useUiStore()
const route = useRoute()
const router = useRouter()

const activeMenu = computed(() => uiStore.activeMenu)

// Split links for left and right of the center button
const leftLinks = [
    { name: 'home', label: 'Home', icon: 'home', href: '/dashboard' },
    { name: 'tasks', label: 'Tasks', icon: 'task_alt', href: '/dashboard/tasks' },
]

const rightLinks = [
    { name: 'records', label: 'Records', icon: 'description', href: '/dashboard/records' },
    { name: 'calendar', label: 'Calendar', icon: 'calendar_today', href: '/dashboard/calendar' },
]

// Handle new record button click
const handleNewRecord = () => {
    router.push('/dashboard/records/new')
    // Or open a modal:
    // uiStore.openNewRecordModal()
}

// Automatically update menu based on route
watch(
    () => route.path,
    (path) => {
        if (path.startsWith('/dashboard/tasks')) uiStore.setActiveMenu('tasks')
        else if (path.startsWith('/dashboard/records')) uiStore.setActiveMenu('records')
        else if (path.startsWith('/dashboard/calendar')) uiStore.setActiveMenu('calendar')
        else uiStore.setActiveMenu('home')
    },
    { immediate: true }
)
</script>

<style scoped>
.top-shadow {
    box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.08);
}
</style>