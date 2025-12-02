<template>
    <div ref="mainContainer" class="ptr-container">
        <main class="flex-1 px-4 pt-4 pb-24 space-y-3">
            <!-- Pull to Refresh Indicator -->
            <div v-show="isPulling" class="pull-indicator" :style="{ height: pullDistance + 'px' }">
                <div class="pull-content" :class="{ 'refreshing': isRefreshing }">
                    <!-- Pull to refresh state -->
                    <div v-if="!isRefreshing" class="flex items-center gap-3">
                        <!-- Animated arrow that rotates and scales -->
                        <div class="relative">
                            <div class="refresh-arrow"
                                :class="{ 'ready-to-release': pullDistance >= releaseThreshold }">
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                        d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                                </svg>
                            </div>
                            <!-- Glow effect when ready to release -->
                            <div v-if="pullDistance >= releaseThreshold" class="absolute inset-0 glow-effect"></div>
                        </div>

                        <!-- Text that scales and changes -->
                        <div class="text-content">
                            <span v-if="pullDistance < releaseThreshold" class="text-sm font-medium pull-text">
                                Pull to refresh
                            </span>
                            <span v-else class="text-sm font-medium release-text">
                                Release to refresh
                            </span>
                        </div>
                    </div>

                    <!-- Refreshing state -->
                    <div v-else class="flex items-center gap-3">
                        <!-- Animated spinner with gradient -->
                        <div class="spinner-container">
                            <div class="spinner"></div>
                        </div>
                        <span class="text-sm font-medium refreshing-text">Refreshing...</span>
                    </div>

                    <!-- Progress bar at the bottom -->
                    <div class="progress-bar"
                        :style="{ width: Math.min((pullDistance / releaseThreshold) * 100, 100) + '%' }"></div>
                </div>
            </div>

            <!-- Offline Indicator -->
            <div v-if="!isOnline"
                class="mb-4 p-3 bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200 rounded-lg flex items-center gap-2">
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd"
                        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                        clip-rule="evenodd" />
                </svg>
                <span class="text-sm font-medium">You're offline - viewing recent data</span>
            </div>

            <!-- Stale Cache Indicator -->
            <div v-if="showingCachedData && isOnline && isCacheStale"
                class="mb-4 p-3 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-lg flex items-center gap-2 justify-between">
                <div class="flex items-center gap-2">
                    <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                            clip-rule="evenodd" />
                    </svg>
                    <span class="text-sm font-medium">Showing recent data</span>
                </div>
                <button @click="refreshTasks" class="text-sm font-medium underline hover:no-underline">
                    Refresh
                </button>
            </div>

            <!-- Back Online Notification -->
            <div v-if="wasOffline"
                class="mb-4 p-3 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-lg flex items-center gap-2">
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clip-rule="evenodd" />
                </svg>
                <span class="text-sm font-medium">Back online - syncing latest data...</span>
            </div>

            <!-- Loading State -->
            <div v-if="loading" class="flex justify-center items-center py-8">
                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span class="ml-2 text-muted-light dark:text-muted-dark">Loading tasks...</span>
            </div>

            <!-- Error State -->
            <div v-else-if="error" class="text-center py-8">
                <p class="text-red-500 mb-2">Failed to load tasks</p>
                <button @click="loadTasks" class="px-4 py-2 bg-primary text-white rounded text-sm">
                    Try Again
                </button>
            </div>

            <!-- Content -->
            <div v-else>
                <!-- Status Tabs -->
                <div class="flex gap-2 pb-3 overflow-x-auto no-scrollbar">
                    <button @click="updateScope(null)" :class="tabClass(null)"
                        class="px-4 py-2 text-sm font-medium rounded-full shrink-0">
                        All
                    </button>
                    <button @click="updateScope('today')" :class="tabClass('today')"
                        class="px-4 py-2 text-sm font-medium rounded-full shrink-0">
                        Today
                    </button>
                    <button @click="updateScope('upcoming')" :class="tabClass('upcoming')"
                        class="px-4 py-2 text-sm font-medium rounded-full shrink-0">
                        Upcoming
                    </button>
                    <button @click="updateScope('overdue')" :class="tabClass('overdue')"
                        class="px-4 py-2 text-sm font-medium rounded-full shrink-0">
                        Overdue
                    </button>
                </div>

                <!-- Task List -->
                <div v-if="tasks.data && tasks.data.length > 0" class="space-y-3">
                    <TaskCard v-for="task in tasks.data" :key="task.id" :task="task" />

                    <!-- Load More Button -->
                    <div v-if="hasMorePages" class="flex justify-center pt-4">
                        <button @click="loadMore" :disabled="loadingMore"
                            class="px-6 py-2 bg-primary text-white rounded-full text-sm font-medium disabled:opacity-50">
                            <span v-if="loadingMore">Loading...</span>
                            <span v-else>Load More</span>
                        </button>
                    </div>
                </div>

                <!-- Empty State -->
                <EmptyTask v-else />
            </div>

            <!-- Filter Button -->
            <div v-if="tasks.data.length > 0" class="fixed bottom-24 right-4 z-10">
                <button @click="showFilter = true"
                    class="bg-primary text-white rounded-full h-14 w-14 flex items-center justify-center shadow-lg">
                    <span class="material-symbols-outlined">filter_list</span>
                </button>
            </div>
        </main>

        <!-- Filter Modal -->
        <ClientOnly>
            <transition name="slide-up">
                <div v-if="showFilter" class="fixed inset-0 z-50">
                    <!-- Backdrop -->
                    <div class="absolute inset-0 bg-black/40" @click="closeFilter"></div>

                    <!-- Modal -->
                    <div
                        class="absolute bottom-0 w-full bg-background-light dark:bg-background-dark rounded-t-lg shadow-lg flex flex-col max-h-[90vh]">

                        <!-- Header -->
                        <header class="flex-shrink-0 border-b border-border-light dark:border-border-dark">
                            <div class="h-8 flex justify-center items-center">
                                <div class="w-8 h-1 bg-border-light dark:bg-border-dark rounded-full"></div>
                            </div>
                            <div class="flex items-center justify-between px-4 pb-4">
                                <div class="w-10"></div>
                                <h1
                                    class="text-lg font-bold text-foreground-light dark:text-foreground-dark text-center flex-1">
                                    Filter Tasks
                                </h1>
                                <button @click="closeFilter"
                                    class="w-10 h-10 flex items-center justify-center text-muted-light dark:text-muted-dark rounded-full hover:bg-primary/10">
                                    <span class="material-symbols-outlined">close</span>
                                </button>
                            </div>
                        </header>

                        <!-- Main Content -->
                        <main class="flex-1 overflow-y-auto p-4 space-y-6">
                            <!-- Filter by Status -->
                            <section>
                                <h2 class="text-base font-bold text-foreground-light dark:text-foreground-dark mb-3">
                                    Filter by Status
                                </h2>
                                <div class="flex flex-wrap gap-2">
                                    <button v-for="status in statusOptions" :key="status.value"
                                        @click="filters.status = status.value" :class="buttonClass(status.value)">
                                        {{ status.label }}
                                    </button>
                                </div>
                            </section>

                            <!-- Results Per Page -->
                            <section>
                                <h2 class="text-base font-bold text-foreground-light dark:text-foreground-dark mb-3">
                                    Results Per Page
                                </h2>
                                <div class="flex flex-wrap gap-2">
                                    <button v-for="perPage in perPageOptions" :key="perPage"
                                        @click="filters.per_page = perPage" :class="buttonClass(perPage, 'per_page')">
                                        {{ perPage }}
                                    </button>
                                </div>
                            </section>
                        </main>

                        <!-- Footer -->
                        <footer
                            class="flex-shrink-0 p-4 border-t border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark sticky bottom-0">
                            <div class="flex justify-between items-center gap-4">
                                <button @click="resetFilters"
                                    class="w-full py-3 rounded-DEFAULT text-sm font-bold text-muted-light dark:text-muted-dark border border-border-light dark:border-border-dark hover:bg-primary/10">
                                    Reset
                                </button>
                                <button @click="applyFilters"
                                    class="w-full py-3 rounded-DEFAULT text-sm font-bold bg-primary text-white hover:bg-primary/90">
                                    Apply
                                </button>
                            </div>
                        </footer>
                    </div>
                </div>
            </transition>
        </ClientOnly>
    </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useUiStore } from '@/stores/ui'
import { useTaskStore } from '@/stores/taskStore'

definePageMeta({ middleware: ['auth'] })

const uiStore = useUiStore()
uiStore.setActiveMenu('tasks')
uiStore.setTitle('Tasks')
uiStore.setShowBack(false)

const route = useRoute()
const router = useRouter()
const taskStore = useTaskStore()
const { isOnline, wasOffline } = useOnlineStatus()

// Refs
const mainContainer = ref(null)

// Pull to refresh state
const isPulling = ref(false)
const pullDistance = ref(0)
const isRefreshing = ref(false)
const releaseThreshold = 80
const startY = ref(0)
const currentY = ref(0)

// Reactive data
const showFilter = ref(false)
const loading = ref(false)
const loadingMore = ref(false)
const error = ref(null)
const tasks = ref({
    data: [],
    meta: {},
    links: {}
})

// Initialize filters from URL query parameters
const initializeFiltersFromUrl = () => {
    const query = route.query

    return {
        scope: query.scope || null,
        status: query.status || 'all',
        per_page: parseInt(query.per_page) || 6,
        page: parseInt(query.page) || 1
    }
}

// Filters - these will be synced with URL
const filters = reactive(initializeFiltersFromUrl())

// Static arrays
const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'in-progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'new', label: 'New' }
]

const perPageOptions = [6, 12, 24, 48]

// Computed properties from store
const hasMorePages = computed(() => taskStore.hasMorePages)
const showingCachedData = computed(() => taskStore.showingCachedData)
const isCacheStale = computed(() => taskStore.isCacheStale)

// Update URL with current filters
const updateUrl = (skipPageParam = false) => {
    const query = {}

    if (filters.scope) query.scope = filters.scope
    if (filters.status && filters.status !== 'all') query.status = filters.status
    if (filters.per_page && filters.per_page !== 6) query.per_page = filters.per_page

    // Only include page if not skipping and page > 1
    if (!skipPageParam && filters.page > 1) query.page = filters.page

    // Update URL without page reload
    router.replace({ query })
}

// Sync local tasks with store data
const syncTasksFromStore = () => {
    tasks.value.data = taskStore.currentTasks
    tasks.value.meta = taskStore.currentMetadata ? {
        current_page: taskStore.currentMetadata.currentPage,
        last_page: taskStore.currentMetadata.totalPages,
        total: taskStore.currentMetadata.totalItems,
        per_page: filters.per_page
    } : {}
}

// Load tasks function with caching
const loadTasks = async (loadMore = false) => {
    if (loadMore) {
        loadingMore.value = true
    } else {
        loading.value = true
        filters.page = 1 // Reset to first page when loading new filters
    }

    error.value = null

    try {
        if (loadMore) {
            // Use store's loadMore method which handles page increment
            await taskStore.loadMoreTasks()

            // Sync filters.page with store's current page
            filters.page = taskStore.currentPage

            // Update URL to show current page
            updateUrl()
        } else {
            // Use store's fetch method
            const result = await taskStore.fetchTasks(
                'tasks',
                filters.scope,
                filters.status,
                filters.page,
                filters.per_page
            )

            // Update URL (skip page param for page 1)
            updateUrl(filters.page === 1)
        }

        // Sync tasks from store
        syncTasksFromStore()

    } catch (err) {
        error.value = err.message || 'Failed to load tasks'
    } finally {
        loading.value = false
        loadingMore.value = false
    }
}

// Load more tasks for pagination
const loadMore = async () => {
    if (hasMorePages.value && !loadingMore.value) {
        await loadTasks(true)
    }
}

// Filter functions
const updateScope = (scope) => {
    filters.scope = scope
    filters.page = 1
    loadTasks()
}

const applyFilters = () => {
    showFilter.value = false
    filters.page = 1
    loadTasks()
}

const resetFilters = () => {
    filters.scope = null
    filters.status = 'all'
    filters.per_page = 6
    filters.page = 1
    loadTasks()
}

const closeFilter = () => {
    showFilter.value = false
}

// Manual refresh (invalidate cache)
const refreshTasks = async () => {
    await taskStore.refreshAllData()
    syncTasksFromStore()
}

// Pull to refresh handlers
const handleTouchStart = (e) => {
    if (showFilter.value || window.scrollY > 0) return

    startY.value = e.touches[0].clientY
}

const handleTouchMove = (e) => {
    if (showFilter.value || window.scrollY > 0 || isRefreshing.value) return

    currentY.value = e.touches[0].clientY
    const diff = currentY.value - startY.value

    if (diff > 0) {
        e.preventDefault()
        isPulling.value = true
        pullDistance.value = Math.min(diff * 0.5, 120) // Damping effect
    }
}

const handleTouchEnd = async () => {
    if (!isPulling.value) return

    if (pullDistance.value >= releaseThreshold && !isRefreshing.value) {
        isRefreshing.value = true

        try {
            await taskStore.refreshAllData()
            syncTasksFromStore()
        } catch (err) {
        } finally {
            setTimeout(() => {
                isRefreshing.value = false
                isPulling.value = false
                pullDistance.value = 0
            }, 500)
        }
    } else {
        isPulling.value = false
        pullDistance.value = 0
    }

    startY.value = 0
    currentY.value = 0
}

// Mouse events for desktop testing
const handleMouseDown = (e) => {
    if (showFilter.value || window.scrollY > 0) return
    startY.value = e.clientY
}

const handleMouseMove = (e) => {
    if (showFilter.value || window.scrollY > 0 || isRefreshing.value || startY.value === 0) return

    currentY.value = e.clientY
    const diff = currentY.value - startY.value

    if (diff > 0) {
        e.preventDefault()
        isPulling.value = true
        pullDistance.value = Math.min(diff * 0.5, 120)
    }
}

const handleMouseUp = async () => {
    if (!isPulling.value) return

    if (pullDistance.value >= releaseThreshold && !isRefreshing.value) {
        isRefreshing.value = true

        try {
            await taskStore.refreshAllData()
            syncTasksFromStore()
        } catch (err) {
        } finally {
            setTimeout(() => {
                isRefreshing.value = false
                isPulling.value = false
                pullDistance.value = 0
            }, 500)
        }
    } else {
        isPulling.value = false
        pullDistance.value = 0
    }

    startY.value = 0
    currentY.value = 0
}

// UI helper functions
const buttonClass = (value, type = 'status') => {
    const isActive = filters[type] === value
    return `px-4 py-2 text-sm font-medium rounded-full border ${isActive
        ? 'bg-primary text-white border-primary'
        : 'bg-transparent text-muted-light dark:text-muted-dark border-border-light dark:border-border-dark hover:bg-primary/10'
        }`
}

const tabClass = (scope) => {
    const isActive = filters.scope === scope
    return `${isActive
        ? 'bg-primary text-white'
        : 'bg-background-light dark:bg-primary/20 text-background-dark dark:text-background-light'
        }`
}

// Watch for online status changes
watch(isOnline, (online) => {
    taskStore.setOfflineStatus(!online)

    if (online && wasOffline.value) {
        taskStore.backgroundSync()
    }
})

watch(wasOffline, (justCameOnline) => {
    if (justCameOnline) {
    }
})

// Load tasks on client side only
onMounted(() => {
    taskStore.setOfflineStatus(!navigator.onLine)

    if (Object.keys(route.query).length > 0) {
        Object.assign(filters, initializeFiltersFromUrl())
    }
    loadTasks()

    // Add touch event listeners
    const container = mainContainer.value
    if (container) {
        container.addEventListener('touchstart', handleTouchStart, { passive: false })
        container.addEventListener('touchmove', handleTouchMove, { passive: false })
        container.addEventListener('touchend', handleTouchEnd)

        // For desktop testing
        container.addEventListener('mousedown', handleMouseDown)
        container.addEventListener('mousemove', handleMouseMove)
        container.addEventListener('mouseup', handleMouseUp)
    }
})

onBeforeUnmount(() => {
    const container = mainContainer.value
    if (container) {
        container.removeEventListener('touchstart', handleTouchStart)
        container.removeEventListener('touchmove', handleTouchMove)
        container.removeEventListener('touchend', handleTouchEnd)
        container.removeEventListener('mousedown', handleMouseDown)
        container.removeEventListener('mousemove', handleMouseMove)
        container.removeEventListener('mouseup', handleMouseUp)
    }
})
</script>

<style scoped>
.ptr-container {
    position: relative;
    overflow: hidden;
}

.pull-indicator {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    overflow: hidden;
    transition: height 0.2s ease;
    z-index: 50;
    background: linear-gradient(135deg, 
        rgb(var(--color-primary) / 0.1) 0%,
        rgb(var(--color-primary) / 0.05) 50%,
        rgb(var(--color-primary) / 0.02) 100%
    );
    backdrop-filter: blur(10px);
    border-bottom: 1px solid rgb(var(--color-border) / 0.2);
}

.pull-content {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px 20px 20px;
    width: 100%;
    max-width: 280px;
    min-height: 80px;
}

.pull-content.refreshing {
    background: linear-gradient(135deg, 
        rgb(var(--color-primary) / 0.15) 0%,
        rgb(var(--color-primary) / 0.08) 100%
    );
}

/* Arrow animations */
.refresh-arrow {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    transform-origin: center;
}

.refresh-arrow:not(.ready-to-release) {
    transform: rotate(0deg) scale(0.9);
    opacity: 0.7;
}

.refresh-arrow.ready-to-release {
    transform: rotate(180deg) scale(1.1);
    opacity: 1;
    color: rgb(var(--color-primary));
}

.glow-effect {
    border-radius: 50%;
    background: radial-gradient(circle, rgb(var(--color-primary) / 0.3) 0%, transparent 70%);
    animation: pulse-glow 2s ease-in-out infinite;
    filter: blur(8px);
    transform: scale(1.2);
}

/* Text animations */
.text-content {
    transition: all 0.3s ease;
}

.pull-text {
    color: rgb(var(--color-muted));
    transform: scale(0.95);
}

.release-text {
    color: rgb(var(--color-primary));
    font-weight: 600;
    transform: scale(1);
    text-shadow: 0 0 20px rgb(var(--color-primary) / 0.3);
}

.refreshing-text {
    color: rgb(var(--color-primary));
    font-weight: 600;
}

/* Spinner */
.spinner-container {
    position: relative;
    width: 24px;
    height: 24px;
}

.spinner {
    width: 24px;
    height: 24px;
    border: 2px solid transparent;
    border-top: 2px solid rgb(var(--color-primary));
    border-right: 2px solid rgb(var(--color-primary) / 0.3);
    border-bottom: 2px solid rgb(var(--color-primary) / 0.1);
    border-radius: 50%;
    animation: spin 1s linear infinite;
    position: relative;
}

.spinner::before {
    content: '';
    position: absolute;
    top: -2px;
    left: -2px;
    right: -2px;
    bottom: -2px;
    border-radius: 50%;
    background: conic-gradient(transparent, rgb(var(--color-primary) / 0.1), transparent);
    animation: rotate 2s linear infinite;
}

/* Progress bar */
.progress-bar {
    position: absolute;
    bottom: 0;
    left: 0;
    height: 3px;
    background: linear-gradient(90deg, 
        rgb(var(--color-primary)) 0%,
        rgb(var(--color-primary) / 0.8) 50%,
        rgb(var(--color-primary) / 0.4) 100%
    );
    border-radius: 0 2px 2px 0;
    transition: width 0.1s ease;
    box-shadow: 0 0 10px rgb(var(--color-primary) / 0.5);
}

/* Animations */
@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

@keyframes rotate {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

@keyframes pulse-glow {
    0%, 100% { opacity: 0.6; transform: scale(1.2); }
    50% { opacity: 1; transform: scale(1.4); }
}

/* Smooth transitions for the entire component */
.pull-indicator,
.pull-content,
.refresh-arrow,
.text-content {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Enhanced backdrop for dark mode support */
@media (prefers-color-scheme: dark) {
    .pull-indicator {
        background: linear-gradient(135deg, 
            rgb(59 130 246 / 0.15) 0%,
            rgb(59 130 246 / 0.08) 50%,
            rgb(59 130 246 / 0.03) 100%
        );
        border-bottom: 1px solid rgb(255 255 255 / 0.1);
    }
}

/* Responsive adjustments */
@media (max-width: 640px) {
    .pull-content {
        padding: 14px 16px 18px;
        min-height: 70px;
    }
    
    .refresh-arrow {
        width: 20px;
        height: 20px;
    }
    
    .spinner-container {
        width: 20px;
        height: 20px;
    }
    
    .spinner {
        width: 20px;
        height: 20px;
    }
}

.slide-up-enter-active,
.slide-up-leave-active {
    transition: transform 0.3s ease;
}

.slide-up-enter-from,
.slide-up-leave-to {
    transform: translateY(100%);
}

.slide-up-enter-to,
.slide-up-leave-from {
    transform: translateY(0%);
}
</style>