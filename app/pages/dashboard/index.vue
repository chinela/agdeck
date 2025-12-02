<template>
    <div>
        <!-- === STATUS OVERVIEW CARDS === -->
        <div class="p-4 space-y-3">
            <div v-if="loadingMetrics" class="flex justify-center py-8">
                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>

            <template v-else>
                <!-- Overdue Alert -->
                <div v-if="metrics.overdue_count > 0"
                    class="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                    <div class="flex-shrink-0">
                        <svg class="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor"
                            viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="text-sm font-semibold text-red-800 dark:text-red-200">
                            {{ metrics.overdue_count }} Overdue Task{{ metrics.overdue_count > 1 ? 's' : '' }}
                        </p>
                        <p class="text-xs text-red-700 dark:text-red-300 mt-0.5">
                            Requires immediate attention
                        </p>
                    </div>
                    <NuxtLink to="/dashboard/tasks?scope=overdue"
                        class="flex-shrink-0 text-xs font-medium text-red-600 dark:text-red-400 hover:underline">
                        View
                    </NuxtLink>
                </div>

                <!-- Quick Stats -->
                <div class="grid grid-cols-2 gap-3">
                    <NuxtLink to="/dashboard/tasks?scope=today"
                        class="flex flex-col items-center justify-center p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl hover:shadow-md transition-shadow">
                        <p class="text-2xl font-bold text-blue-600 dark:text-blue-400">{{ metrics.today_count }}</p>
                        <p class="text-xs text-blue-700 dark:text-blue-300 text-center mt-1">Today</p>
                    </NuxtLink>

                    <NuxtLink to="/dashboard/tasks?scope=overdue"
                        class="flex flex-col items-center justify-center p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl hover:shadow-md transition-shadow">
                        <p class="text-2xl font-bold text-red-600 dark:text-red-400">{{ metrics.overdue_count }}</p>
                        <p class="text-xs text-red-700 dark:text-red-300 text-center mt-1">Overdue</p>
                    </NuxtLink>

                    <NuxtLink to="/dashboard/tasks?scope=upcoming"
                        class="flex flex-col items-center justify-center p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl hover:shadow-md transition-shadow">
                        <p class="text-2xl font-bold text-amber-600 dark:text-amber-400">{{ metrics.upcoming_count }}
                        </p>
                        <p class="text-xs text-amber-700 dark:text-amber-300 text-center mt-1">Upcoming</p>
                    </NuxtLink>

                    <div
                        class="flex flex-col items-center justify-center p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
                        <p class="text-2xl font-bold text-green-600 dark:text-green-400">{{ metrics.completed_today }}
                        </p>
                        <p class="text-xs text-green-700 dark:text-green-300 text-center mt-1">Done Today</p>
                    </div>
                </div>
            </template>
        </div>

        <!-- === QUICK ACTIONS === -->
        <div class="px-4 pb-4">
            <h2 class="text-sm font-semibold text-content-light dark:text-content-dark mb-3">Quick Actions</h2>
            <div class="grid grid-cols-2 gap-3">
                <NuxtLink to="/dashboard/calendar"
                    class="group flex items-center gap-3 p-4 rounded-xl bg-background-light border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow duration-200 dark:bg-background-dark/50">
                    <div class="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 flex-shrink-0">
                        <svg class="text-primary w-6 h-6" fill="none" stroke="currentColor" stroke-linecap="round"
                            stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                            <line x1="16" y1="2" x2="16" y2="6"></line>
                            <line x1="8" y1="2" x2="8" y2="6"></line>
                            <line x1="3" y1="10" x2="21" y2="10"></line>
                        </svg>
                    </div>
                    <p class="font-medium text-sm text-content-light dark:text-content-dark">Calendar</p>
                </NuxtLink>

                <NuxtLink to="/dashboard/records"
                    class="group flex items-center gap-3 p-4 rounded-xl bg-background-light border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow duration-200 dark:bg-background-dark/50">
                    <div class="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 flex-shrink-0">
                        <svg class="text-primary w-6 h-6" fill="none" stroke="currentColor" stroke-linecap="round"
                            stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                            <polyline points="14 2 14 8 20 8"></polyline>
                            <line x1="16" y1="13" x2="8" y2="13"></line>
                            <line x1="16" y1="17" x2="8" y2="17"></line>
                        </svg>
                    </div>
                    <p class="font-medium text-sm text-content-light dark:text-content-dark">All Records</p>
                </NuxtLink>
            </div>
        </div>

        <!-- === TODAY'S TASKS === -->
        <main class="flex-1 px-4 pb-24 space-y-3">
            <div class="flex items-center justify-between mb-3">
                <h2 class="text-lg font-bold text-content-light dark:text-content-dark">Today's Tasks</h2>
                <NuxtLink to="/dashboard/tasks?scope=today" class="text-xs font-medium text-primary hover:underline">
                    View All
                </NuxtLink>
            </div>

            <!-- Loading State -->
            <div v-if="loadingTasks" class="flex justify-center py-8">
                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>

            <!-- Tasks List -->
            <div v-else-if="todayTasks.length > 0" class="space-y-3">
                <TaskCard v-for="task in todayTasks" :key="task.id" :task="task" />
            </div>

            <!-- Empty State -->
            <EmptyTask v-else />
        </main>
    </div>
</template>

<script setup lang="js">
import { useUiStore } from '~/stores/ui'

definePageMeta({ middleware: ['auth'] })

// Setup UI state
const uiStore = useUiStore()
uiStore.setActiveMenu('home')
uiStore.setTitle('Dashboard')

// Load dashboard data with caching
const {
    loadingMetrics,
    loadingTasks,
    metrics,
    todayTasks,
    refreshDashboardData
} = useDashboardData()

// Load data on mount
onMounted(() => {
    refreshDashboardData()
})
</script>
