<template>
    <div>
        <main class="flex-1 overflow-y-auto p-6">
            <!-- Loading State -->
            <div v-if="loading" class="flex justify-center items-center py-8">
                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span class="ml-2 text-muted-light dark:text-muted-dark">Loading record details...</span>
            </div>

            <!-- Error State -->
            <div v-else-if="error" class="text-center py-8">
                <p class="text-red-500 mb-2">Failed to load record details</p>
                <button @click="loadRecord" class="px-4 py-2 bg-primary text-white rounded text-sm">
                    Try Again
                </button>
            </div>

            <!-- Content -->
            <div v-else-if="record" class="space-y-6">
                <!-- Record Details -->
                <div
                    class="rounded-lg border border-border-light bg-background-light dark:border-border-dark dark:bg-background-dark">
                    <!-- Record Information -->
                    <div
                        class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                        <p class="text-base text-subtle-light dark:text-subtle-dark">Date Recorded</p>
                        <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                            {{ formatDate(record.created_at) }}
                        </p>
                    </div>
                    <div
                        class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                        <p class="text-base text-subtle-light dark:text-subtle-dark">Pen</p>
                        <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                            {{ record.pen?.name || 'N/A' }}
                        </p>
                    </div>
                    <div
                        class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                        <p class="text-base text-subtle-light dark:text-subtle-dark">Indicator</p>
                        <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                            {{ record.indicator?.description || 'N/A' }}
                        </p>
                    </div>
                    <div
                        class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                        <p class="text-base text-subtle-light dark:text-subtle-dark">Data Type</p>
                        <span :class="dataTypeClass" class="px-2 py-1 text-xs font-medium rounded-full">
                            {{ record.indicator?.data_type || 'N/A' }}
                        </span>
                    </div>
                    <div
                        class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                        <p class="text-base text-subtle-light dark:text-subtle-dark">Reading</p>
                        <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                            {{ record.reading || 'N/A' }}
                            <span v-if="record.unit && record.unit.name !== 'None'" class="text-sm text-subtle-light dark:text-subtle-dark">
                                {{ record.unit.symbol || record.unit.name }}
                            </span>
                        </p>
                    </div>
                    <div
                        class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                        <p class="text-base text-subtle-light dark:text-subtle-dark">Recorded By</p>
                        <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                            {{ record.recorded_by?.full_name || 'N/A' }}
                        </p>
                    </div>
                    <div
                        class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                        <p class="text-base text-subtle-light dark:text-subtle-dark">Indicator Code</p>
                        <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                            {{ record.indicator?.code || 'N/A' }}
                        </p>
                    </div>
                </div>

                <!-- Task Information -->
                <div v-if="record.task" class="space-y-4">
                    <h2 class="text-xl font-bold text-foreground-light dark:text-foreground-dark">Related Task</h2>
                    <div
                        class="rounded-lg border border-border-light bg-background-light dark:border-border-dark dark:bg-background-dark">
                        <div
                            class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Task Routine</p>
                            <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                                {{ record.task.routine?.name?.name || 'N/A' }}
                            </p>
                        </div>
                        <div
                            class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Due Date</p>
                            <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                                {{ record.task.due_date_formatted || 'N/A' }}
                            </p>
                        </div>
                        <div
                            class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Task Status</p>
                            <span :class="taskStatusClass" class="px-2 py-1 text-xs font-medium rounded-full capitalize">
                                {{ record.task.status }}
                            </span>
                        </div>
                        <div
                            class="flex items-center justify-between px-4 py-3">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Cycle</p>
                            <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                                {{ record.task.routine?.cycle?.batch || 'N/A' }}
                            </p>
                        </div>
                    </div>
                </div>

                <!-- Routine Information -->
                <div v-if="record.routine" class="space-y-4">
                    <h2 class="text-xl font-bold text-foreground-light dark:text-foreground-dark">Routine Details</h2>
                    <div
                        class="rounded-lg border border-border-light bg-background-light dark:border-border-dark dark:bg-background-dark">
                        <div
                            class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Frequency</p>
                            <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                                {{ record.routine.intervals || 'N/A' }}
                            </p>
                        </div>
                        <div
                            class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Iteration</p>
                            <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                                {{ record.routine.iteration || 'N/A' }}
                            </p>
                        </div>
                        <div
                            class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Start Date</p>
                            <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                                {{ formatDate(record.routine.start) || 'N/A' }}
                            </p>
                        </div>
                        <div
                            class="flex items-center justify-between px-4 py-3">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Routine Status</p>
                            <span :class="routineStatusClass" class="px-2 py-1 text-xs font-medium rounded-full capitalize">
                                {{ record.routine.status }}
                            </span>
                        </div>
                    </div>
                </div>

                <!-- Cycle Information -->
                <div v-if="record.routine?.cycle" class="space-y-4">
                    <h2 class="text-xl font-bold text-foreground-light dark:text-foreground-dark">Cycle Information</h2>
                    <div
                        class="rounded-lg border border-border-light bg-background-light dark:border-border-dark dark:bg-background-dark">
                        <div
                            class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Batch</p>
                            <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                                {{ record.routine.cycle.batch || 'N/A' }}
                            </p>
                        </div>
                        <div
                            class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Breed</p>
                            <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                                {{ record.routine.cycle.breed || 'N/A' }}
                            </p>
                        </div>
                        <div
                            class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Duration</p>
                            <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                                {{ record.routine.cycle.duration }} days
                            </p>
                        </div>
                        <div
                            class="flex items-center justify-between border-b border-border-light px-4 py-3 dark:border-border-dark">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Progress</p>
                            <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                                {{ record.routine.cycle.progress }}%
                            </p>
                        </div>
                        <div
                            class="flex items-center justify-between px-4 py-3">
                            <p class="text-base text-subtle-light dark:text-subtle-dark">Days Left</p>
                            <p class="text-base font-medium text-foreground-light dark:text-foreground-dark">
                                {{ record.routine.cycle.days_left }} days
                            </p>
                        </div>
                    </div>
                </div>

                <!-- Notes -->
                <div class="space-y-4">
                    <h2 class="text-xl font-bold text-foreground-light dark:text-foreground-dark">Remarks</h2>
                    <div
                        class="rounded-lg border border-border-light bg-background-light p-4 dark:border-border-dark dark:bg-background-dark">
                        <p v-if="record.remarks" class="text-foreground-light dark:text-foreground-dark">
                            {{ record.remarks }}
                        </p>
                        <p v-else class="text-subtle-light dark:text-subtle-dark">
                            No remarks added for this record.
                        </p>
                    </div>
                </div>

                <!-- Related Pens -->
                <div v-if="record.task?.related_pens && record.task.related_pens.length > 0" class="space-y-4">
                    <h2 class="text-xl font-bold text-foreground-light dark:text-foreground-dark">Related Pens</h2>
                    <div class="grid grid-cols-1 gap-3">
                        <div v-for="pen in record.task.related_pens" :key="pen.id"
                            class="rounded-lg border border-border-light bg-background-light p-4 dark:border-border-dark dark:bg-background-dark">
                            <div class="flex items-center justify-between">
                                <div>
                                    <p class="font-medium text-foreground-light dark:text-foreground-dark">
                                        {{ pen.name }}
                                    </p>
                                    <p class="text-sm text-subtle-light dark:text-subtle-dark">
                                        {{ pen.serial }} • {{ pen.type }}
                                    </p>
                                </div>
                                <span :class="penTypeClass(pen.type_color)" 
                                      class="px-2 py-1 text-xs rounded-full">
                                    {{ pen.type }}
                                </span>
                            </div>
                            <p v-if="pen.flooring_area" class="text-sm text-subtle-light dark:text-subtle-dark mt-2">
                                Area: {{ pen.flooring_area }}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useUiStore } from '~/stores/ui'

definePageMeta({ middleware: ['auth'] })

const uiStore = useUiStore()
uiStore.setActiveMenu('records')
uiStore.setTitle('Record Details')
uiStore.setShowBack(true)

const route = useRoute()
const { fetchApi } = useApi()

// Reactive data
const loading = ref(false)
const error = ref(null)
const record = ref(null)

// Computed classes
const dataTypeClass = computed(() => {
    const dataType = record.value?.indicator?.data_type?.toLowerCase()
    const classes = {
        text: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
        number: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
        'yes/no': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
        date: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300'
    }
    return classes[dataType] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
})

const taskStatusClass = computed(() => {
    const status = record.value?.task?.status
    const statusCode = record.value?.task?.status_code
    
    const classes = {
        new: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
        pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
        completed: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
        cancelled: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
    }
    
    return classes[status] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
})

const routineStatusClass = computed(() => {
    const status = record.value?.routine?.status
    const classes = {
        pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
        active: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
        completed: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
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

// Format date function
const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    try {
        const date = new Date(dateString)
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        })
    } catch {
        return dateString
    }
}

// Load record function
const loadRecord = async () => {
    loading.value = true
    error.value = null
    try {
        const recordId = route.params.slug
        const response = await fetchApi(`/records/${recordId}`)
        record.value = response.data
        
    } catch (err) {
        error.value = err.message || 'Failed to load record details'
        console.error('Error loading record:', err)
    } finally {
        loading.value = false
    }
}

// Load record on component mount
onMounted(() => {
    uiStore.setTitle('Record Details')
    loadRecord()
})
</script>

<style scoped>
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