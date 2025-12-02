<template>
    <div>
        <main class="flex-grow px-4 pt-6 pb-20">
            <!-- Loading State -->
            <div v-if="loading" class="flex justify-center items-center py-8">
                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span class="ml-2 text-muted-light dark:text-muted-dark">Loading task details...</span>
            </div>

            <!-- Error State -->
            <div v-else-if="error" class="text-center py-8">
                <p class="text-red-500 mb-2">{{ error }}</p>
                <button @click="loadTask" class="px-4 py-2 bg-primary text-white rounded text-sm">
                    Try Again
                </button>
            </div>

            <!-- Content -->
            <div v-else-if="task" class="space-y-6">
                <!-- Cache Indicator -->
                <div v-if="showingCachedData" class="px-4 py-2 bg-yellow-100 dark:bg-yellow-900/30 border border-yellow-300 dark:border-yellow-700 rounded-lg">
                    <div class="flex items-center text-yellow-800 dark:text-yellow-300">
                        <span class="material-symbols-outlined text-sm mr-2">cloud_off</span>
                        <span class="text-sm font-medium">Showing recent data</span>
                        <button @click="refreshTask" class="ml-auto text-xs underline hover:no-underline">
                            Refresh
                        </button>
                    </div>
                </div>

                <!-- Task Properties -->
                <div
                    class="p-4 bg-white dark:bg-background-dark rounded-lg shadow-sm border border-border-light dark:border-border-dark">
                    <div class="flex items-center justify-between mb-4">
                        <h2 class="text-base font-semibold text-foreground-light dark:text-foreground-dark">
                            Task Properties
                        </h2>
                        <button @click="refreshTask" 
                            class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            :disabled="refreshing">
                            <span class="material-symbols-outlined text-lg" 
                                  :class="{'animate-spin': refreshing}">refresh</span>
                        </button>
                    </div>

                    <div class="space-y-4">
                        <div class="flex justify-between items-center">
                            <p class="text-sm text-muted-light dark:text-muted-dark">Routine</p>
                            <p class="text-sm font-medium text-foreground-light dark:text-foreground-dark">
                                {{ task.routine.name?.name || 'N/A' }}
                            </p>
                        </div>

                        <div class="flex justify-between items-center">
                            <p class="text-sm text-muted-light dark:text-muted-dark">Frequency</p>
                            <p class="text-sm font-medium text-foreground-light dark:text-foreground-dark">
                                {{ task.routine.intervals || 'N/A' }}
                            </p>
                        </div>

                        <div class="flex justify-between items-center">
                            <p class="text-sm text-muted-light dark:text-muted-dark">Status</p>
                            <span :class="statusClass" class="px-2 py-1 text-xs font-medium rounded-full capitalize">
                                {{ task.status }}
                            </span>
                        </div>

                        <div class="flex justify-between items-center">
                            <p class="text-sm text-muted-light dark:text-muted-dark">Task Due Date</p>
                            <p class="text-sm font-medium text-foreground-light dark:text-foreground-dark">
                                {{ task.due_date_formatted }}
                            </p>
                        </div>

                        <div v-if="task.assignee" class="flex justify-between items-center">
                            <p class="text-sm text-muted-light dark:text-muted-dark">Assigned To</p>
                            <p class="text-sm font-medium text-foreground-light dark:text-foreground-dark">
                                {{ task.assignee?.full_name || 'N/A' }}
                            </p>
                        </div>

                        <div v-if="task.recorded" class="flex justify-between items-center">
                            <p class="text-sm text-muted-light dark:text-muted-dark">Recorded By</p>
                            <p class="text-sm font-medium text-foreground-light dark:text-foreground-dark">
                                {{ task.recorded?.full_name || 'N/A' }}
                            </p>
                        </div>

                        <div class="flex justify-between items-center">
                            <p class="text-sm text-muted-light dark:text-muted-dark">Pen</p>
                            <p class="text-sm font-medium text-foreground-light dark:text-foreground-dark">
                                {{ task.pen?.name || 'N/A' }}
                            </p>
                        </div>

                        <div class="flex justify-between items-center">
                            <p class="text-sm text-muted-light dark:text-muted-dark">Cycle</p>
                            <p class="text-sm font-medium text-foreground-light dark:text-foreground-dark">
                                {{ task.routine.cycle?.batch || 'N/A' }}
                            </p>
                        </div>

                        <div v-if="task.routine.comments" class="">
                            <p class="text-sm text-muted-light dark:text-muted-dark">Comments</p>
                            <p class="text-sm font-medium text-foreground-light dark:text-foreground-dark">
                                {{ task.routine.comments }}
                            </p>
                        </div>
                    </div>
                </div>

                <!-- Routine Indicators -->
                <div v-if="task.indicators && task.indicators.length > 0"
                    class="p-4 bg-white dark:bg-background-dark rounded-lg shadow-sm border border-border-light dark:border-border-dark">
                    <h2 class="text-base font-semibold text-foreground-light dark:text-foreground-dark mb-4">
                        Indicators
                    </h2>

                    <div class="space-y-3">
                        <div v-for="indicator in task.indicators" :key="indicator.id"
                            class="p-3 bg-card-light dark:bg-card-dark rounded-lg border border-border-light dark:border-border-dark">

                            <!-- Indicator Header -->
                            <div class="mb-2">
                                <div class="flex items-start justify-between gap-2 mb-1">
                                    <p
                                        class="text-sm font-medium text-foreground-light dark:text-foreground-dark flex-1">
                                        {{ indicator.description }}
                                    </p>
                                    <span
                                        class="px-2 py-0.5 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded whitespace-nowrap">
                                        {{ indicator.code }}
                                    </span>
                                </div>
                            </div>

                            <!-- Result -->
                            <div class="mb-2 pb-2 border-b border-border-light dark:border-border-dark">
                                <p class="text-xs text-muted-light dark:text-muted-dark mb-1">Result</p>
                                <p
                                    class="text-sm font-medium text-foreground-light dark:text-foreground-dark break-words">
                                    {{ indicator.pivot.value }}{{ indicator.unit?.symbol ? `${indicator.unit.symbol}` :
                                        '' }}
                                </p>
                            </div>

                            <!-- Remarks -->
                            <div v-if="indicator.pivot.remarks">
                                <p class="text-xs text-muted-light dark:text-muted-dark mb-1">Remarks</p>
                                <p class="text-sm text-foreground-light dark:text-foreground-dark break-words">
                                    {{ indicator.pivot.remarks }}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Related Pens -->
                <div v-if="task.related_pens && task.related_pens.length > 0"
                    class="p-4 bg-white dark:bg-background-dark rounded-lg shadow-sm border border-border-light dark:border-border-dark">
                    <h2 class="text-base font-semibold text-foreground-light dark:text-foreground-dark mb-4">
                        Related Pens
                    </h2>

                    <div class="grid grid-cols-1 gap-2">
                        <div v-for="pen in task.related_pens" :key="pen.id"
                            class="flex items-center justify-between p-3 bg-card-light dark:bg-card-dark rounded border border-border-light dark:border-border-dark">
                            <div>
                                <p class="text-sm font-medium text-foreground-light dark:text-foreground-dark">
                                    {{ pen.name }}
                                </p>
                                <p class="text-xs text-muted-light dark:text-muted-dark">
                                    {{ pen.serial }} • {{ pen.type }}
                                </p>
                            </div>
                            <span :class="penTypeClass(pen.type_color)" class="px-2 py-1 text-xs rounded-full">
                                {{ pen.type }}
                            </span>
                        </div>
                    </div>
                </div>

                <!-- Task History -->
                <div>
                    <h2 class="text-base font-semibold text-foreground-light dark:text-foreground-dark mb-4 px-1">
                        Task History
                    </h2>

                    <div class="space-y-3">
                        <div v-if="task.action_date"
                            class="p-4 bg-white dark:bg-background-dark rounded-lg shadow-sm border border-border-light dark:border-border-dark flex items-center justify-between">
                            <div>
                                <p class="text-sm font-medium text-foreground-light dark:text-foreground-dark">
                                    Task Completed
                                </p>
                                <p class="text-sm text-muted-light dark:text-muted-dark">
                                    Action Date: {{ formatDate(task.action_date) }}
                                </p>
                                <p class="text-xs text-muted-light dark:text-muted-dark mt-1">
                                    Last Updated: {{ formatDate(task.updated_at) }}
                                </p>
                            </div>
                            <p class="text-xs text-muted-light dark:text-muted-dark">
                                {{ task.recorded?.full_name }}
                            </p>
                        </div>

                        <div
                            class="p-4 bg-white dark:bg-background-dark rounded-lg shadow-sm border border-border-light dark:border-border-dark flex items-center justify-between">
                            <div>
                                <p class="text-sm font-medium text-foreground-light dark:text-foreground-dark">
                                    Task Created
                                </p>
                                <p class="text-xs text-muted-light dark:text-muted-dark mt-1">
                                    {{ formatDate(task.created_at) }}
                                </p>
                            </div>
                            <p class="text-xs text-muted-light dark:text-muted-dark">
                                {{ task.recorded?.full_name }}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </main>

        <!-- Floating Action Button -->
        <button v-if="task && task.status !== 'completed' && task.status !== 'cancelled'" @click="showDrawer = true"
            class="fab fixed bottom-24 right-5 flex items-center justify-center bg-primary text-white font-semibold rounded-full shadow-lg h-14 px-5 gap-2 active:scale-95 transition-transform duration-150 ease-in-out">
            <span class="text-xl leading-none">+</span>
            <span class="text-sm">Record Task</span>
        </button>

        <!-- New Record Drawer -->
        <ClientOnly>
            <transition name="slide-up">
                <div v-if="showDrawer" class="fixed inset-0 z-50">
                    <!-- Backdrop -->
                    <div class="absolute inset-0 bg-black/40" @click="closeDrawer"></div>

                    <!-- Drawer -->
                    <div
                        class="absolute bottom-0 w-full bg-background-light dark:bg-background-dark rounded-t-2xl shadow-2xl flex flex-col max-h-[90vh]">
                        <!-- Handle -->
                        <div class="flex justify-center py-3">
                            <div class="w-12 h-1.5 bg-border-light dark:bg-border-dark rounded-full"></div>
                        </div>

                        <!-- Header -->
                        <header class="flex-shrink-0 border-b border-border-light dark:border-border-dark px-4 pb-4">
                            <div class="flex items-center justify-between">
                                <h2 class="text-xl font-bold text-foreground-light dark:text-foreground-dark">
                                    New Record
                                </h2>
                                <button @click="closeDrawer"
                                    class="w-10 h-10 flex items-center justify-center rounded-full hover:bg-primary/10 text-muted-light dark:text-muted-dark">
                                    <span class="material-symbols-outlined">close</span>
                                </button>
                            </div>
                        </header>

                        <!-- Content -->
                        <main class="flex-1 overflow-y-auto">
                            <!-- Indicators Tab -->
                            <div v-if="activeTab === 'indicators'" class="p-4 space-y-6">
                                <div v-for="indicator in task.indicators" :key="indicator.id" class="space-y-3">
                                    <input type="hidden" v-model="indicator.id" />
                                    <!-- Indicator Header -->
                                    <div class="flex items-start justify-between gap-2">
                                        <div class="flex-1">
                                            <label
                                                class="block text-sm font-semibold text-foreground-light dark:text-foreground-dark mb-1">
                                                {{ indicator.description }}
                                            </label>
                                        </div>
                                    </div>

                                    <!-- Input Field -->
                                    <div>
                                        <!-- Number Input -->
                                        <input v-if="indicator.data_type === 'Number'"
                                            v-model="newRecord.indicators[indicator.id].value" type="number"
                                            class="w-full px-4 py-3 rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-background-dark text-foreground-light dark:text-foreground-dark focus:ring-2 focus:ring-primary focus:border-transparent"
                                            placeholder="Enter number" />

                                        <!-- Yes/No Buttons -->
                                        <div v-else-if="indicator.data_type === 'Yes/No'" class="flex gap-3">
                                            <button type="button"
                                                @click="newRecord.indicators[indicator.id].value = 'Yes'" :class="[
                                                    'flex-1 py-3 px-4 rounded-lg font-medium transition-all border',
                                                    newRecord.indicators[indicator.id].value === 'Yes'
                                                        ? 'border-primary bg-purple-100 text-foreground-dark'
                                                        : 'bg-card-light dark:bg-card-dark text-foreground-light dark:text-foreground-dark border-border-light dark:border-border-dark'
                                                ]">
                                                Yes
                                            </button>

                                            <button type="button"
                                                @click="newRecord.indicators[indicator.id].value = 'No'" :class="[
                                                    'flex-1 py-3 px-4 rounded-lg font-medium transition-all border',
                                                    newRecord.indicators[indicator.id].value === 'No'
                                                        ? 'border-primary bg-purple-100 text-foreground-dark'
                                                        : 'bg-card-light dark:bg-card-dark text-foreground-light dark:text-foreground-dark border-border-light dark:border-border-dark'
                                                ]">
                                                No
                                            </button>

                                        </div>

                                        <!-- Text Input -->
                                        <input v-else v-model="newRecord.indicators[indicator.id].value" type="text"
                                            class="w-full px-4 py-3 rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-background-dark text-foreground-light dark:text-foreground-dark focus:ring-2 focus:ring-primary focus:border-transparent"
                                            placeholder="Enter text" />
                                    </div>

                                    <!-- Remarks -->
                                    <div>
                                        <label
                                            class="block text-xs font-medium text-muted-light dark:text-muted-dark mb-2">
                                            Remarks (Optional)
                                        </label>
                                        <textarea v-model="newRecord.indicators[indicator.id].remarks" rows="2"
                                            class="w-full px-3 py-2 text-sm rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-background-dark text-foreground-light dark:text-foreground-dark focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                                            placeholder="Add any notes or observations..."></textarea>
                                    </div>

                                    <!-- Divider -->
                                    <div v-if="indicator.id !== task.indicators[task.indicators.length - 1].id"
                                        class="border-t border-border-light dark:border-border-dark pt-6"></div>
                                </div>
                            </div>
                        </main>

                        <!-- Footer -->
                        <footer
                            class="flex-shrink-0 p-4 border-t border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark sticky bottom-0">
                            <div class="flex gap-3">
                                <button @click="closeDrawer"
                                    class="flex-1 py-3 rounded-lg text-sm font-bold text-muted-light dark:text-muted-dark border border-border-light dark:border-border-dark hover:bg-primary/10 transition-colors">
                                    Cancel
                                </button>
                                <button @click="saveRecord" :disabled="!isFormValid || savingRecord"
                                    class="flex-1 py-3 rounded-lg text-sm font-bold bg-primary text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2">
                                    <span v-if="savingRecord" class="animate-spin">⟳</span>
                                    {{ savingRecord ? 'Saving...' : 'Save Record' }}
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
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useUiStore } from '~/stores/ui'
import { useTaskStore } from '~/stores/taskStore'
import { useSyncQueueStore } from '~/stores/syncQueue'

definePageMeta({ middleware: ['auth'] })

const uiStore = useUiStore()
const taskStore = useTaskStore()
const syncQueueStore = useSyncQueueStore()

uiStore.setActiveMenu('tasks')
uiStore.setShowBack(true)

const route = useRoute()
const { fetchApi } = useApi()

// Reactive data
const showDrawer = ref(false)
const loading = ref(false)
const refreshing = ref(false)
const savingRecord = ref(false)
const error = ref(null)
const task = ref(null)
const activeTab = ref('indicators')
const showingCachedData = ref(false)

const newRecord = ref({
    indicators: {}
})

// Status class computed
const statusClass = computed(() => {
    const status = task.value?.status

    const classes = {
        new: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
        pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
        completed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
        cancelled: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
        overdue: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300'
    }

    return classes[status] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
})

// Pen type class
const penTypeClass = (typeColor) => {
    const classes = {
        warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
        success: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
        danger: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
        info: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
    }
    return classes[typeColor] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
}

// Form validation
const isFormValid = computed(() => {
    // Ensure ALL indicators have a non-empty value
    return Object.values(newRecord.value.indicators).every(
        ind => ind.value !== null && ind.value !== undefined && ind.value !== ''
    )
})

// Initialize indicators in newRecord
const initializeIndicators = () => {
    if (task.value && task.value.indicators) {
        const indicators = {}
        task.value.indicators.forEach(indicator => {
            indicators[indicator.id] = {
                value: '',
                remarks: ''
            }
        })
        newRecord.value.indicators = indicators
    }
}

// Load task function with caching
const loadTask = async (forceRefresh = false) => {
    const taskId = route.params.slug
    
    try {
        loading.value = true
        error.value = null
        showingCachedData.value = false

        console.log(`🔍 Loading task details: ${taskId}, forceRefresh: ${forceRefresh}`)

        // Use the task store's caching system
        const taskData = await taskStore.fetchTaskDetails(taskId, forceRefresh)
        
        if (taskData) {
            task.value = taskData
            initializeIndicators()
            
            // Check if we're showing cached data
            showingCachedData.value = taskStore.showingCachedData || false
            
            console.log(`✅ Task details loaded${showingCachedData.value ? ' from cache' : ''}: ${taskId}`)
        } else {
            throw new Error('Failed to load task details')
        }
    } catch (err) {
        error.value = err.message || 'Failed to load task details'
        console.error('Error loading task:', err)
        
        // If we have cached data in store, use it as fallback
        const cachedTask = taskStore.getTaskDetails(taskId)
        if (cachedTask) {
            task.value = cachedTask.data
            initializeIndicators()
            showingCachedData.value = true
            error.value = 'Network error - showing recent data'
            console.log('📦 Fallback to cached data due to error')
        }
    } finally {
        loading.value = false
        refreshing.value = false
    }
}
const $toast = useToast()

// Refresh task data
const refreshTask = async () => {
    refreshing.value = true
    await loadTask(true) // Force refresh
}

function closeDrawer() {
    showDrawer.value = false
    activeTab.value = 'indicators'
}

const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    })
}

async function saveRecord() {
    const taskId = route.params.slug
    
    try {
        savingRecord.value = true

        // Build the indicators array (include remarks)
        const indicators = Object.entries(newRecord.value.indicators).map(([id, data]) => ({
            id: Number(id),
            value: data.value,
            remarks: data.remarks ?? ''
        }))

        console.log('💾 Saving record:', indicators)

        // Check if offline
        if (syncQueueStore.isOffline || !navigator.onLine) {
            // Queue the record for later sync
            syncQueueStore.addRecordToQueue(taskId, indicators, 'create_record')
            
            closeDrawer()
            
            // Reset the form
            initializeIndicators()
            
            console.log('📴 Record queued for offline sync')
            return
        }

        // If online, try to save immediately
        try {
            await fetchApi(`/records/${taskId}`, {
                method: 'POST',
                body: { indicators }
            })

            // Success - refresh task data and invalidate cache
            await taskStore.refreshTaskDetails(taskId)
            await loadTask(true) // Force refresh to get latest data
            
            closeDrawer()
            
            // Show success message
            $toast.success({
                title: 'Success', 
                message: 'Record saved successfully',
                position: 'topCenter'
            })
            
            console.log('✅ Record saved successfully online')
            
        } catch (err) {
            console.error('❌ Error saving record online:', err)
            
            // If the save failed due to network issues, queue it
            if (err.message?.includes('network') || err.message?.includes('fetch')) {
                syncQueueStore.addRecordToQueue(taskId, indicators, 'create_record')
                closeDrawer()
                console.log('📴 Network error - Record queued for sync')
            } else {
                // Other errors (validation, server errors, etc.)
                $toast.error({
                    title: 'Error', 
                    message: err.message || 'Failed to save record',
                    position: 'topCenter'
                })
            }
        }
        
    } catch (err) {
        console.error('Error in saveRecord:', err)
        $toast.error({
            title: 'Error', 
            message: 'An unexpected error occurred',
            position: 'topCenter'
        })
    } finally {
        savingRecord.value = false
    }
}

// Load task on component mount
onMounted(() => {
    uiStore.setTitle('Task Details')
    loadTask()
})

// Cleanup when component unmounts
onUnmounted(() => {
    // Clear current task details from memory to free up space
    if (route.params.slug) {
        taskStore.clearTaskDetailsFromMemory(route.params.slug)
    }
})
</script>

<style scoped>
.fab {
    background-color: #845adf;
}

.fab:hover {
    background-color: rgba(132, 90, 223, 0.9);
}

/* Transition */
.slide-up-enter-active,
.slide-up-leave-active {
    transition: all 0.3s ease;
}

.slide-up-enter-from,
.slide-up-leave-to {
    transform: translateY(100%);
    opacity: 0;
}
</style>