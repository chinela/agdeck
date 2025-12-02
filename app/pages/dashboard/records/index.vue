<template>
    <div>
        <main class="flex-1 px-4 pt-4 pb-24 space-y-3">
            <!-- Loading State -->
            <div v-if="loading" class="flex justify-center items-center py-8">
                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span class="ml-2 text-muted-light dark:text-muted-dark">Loading records...</span>
            </div>

            <!-- Error State -->
            <div v-else-if="error" class="text-center py-8">
                <p class="text-red-500 mb-2">Failed to load records</p>
                <button @click="loadRecords" class="px-4 py-2 bg-primary text-white rounded text-sm">
                    Try Again
                </button>
            </div>

            <!-- Content -->
            <div v-else>
                <!-- Records List -->
                <div v-if="records.data && records.data.length > 0" class="space-y-3">
                    <RecordCard v-for="record in records.data" :key="record.id" :record="record" />
                    
                    <!-- Load More Button -->
                    <div v-if="hasMorePages" class="flex justify-center pt-4">
                        <button 
                            @click="loadMore" 
                            :disabled="loadingMore"
                            class="px-6 py-2 bg-primary text-white rounded-full text-sm font-medium disabled:opacity-50"
                        >
                            <span v-if="loadingMore">Loading...</span>
                            <span v-else>Load More</span>
                        </button>
                    </div>
                </div>

                <!-- Empty State -->
                <EmptyRecord v-else />
            </div>

            <!-- Filter Button -->
            <div class="fixed bottom-24 right-4 z-10">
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
                                    Filter Records
                                </h1>
                                <button @click="closeFilter"
                                    class="w-10 h-10 flex items-center justify-center text-muted-light dark:text-muted-dark rounded-full hover:bg-primary/10">
                                    <span class="material-symbols-outlined">close</span>
                                </button>
                            </div>
                        </header>

                        <!-- Main Content -->
                        <main class="flex-1 overflow-y-auto p-4 space-y-6">
                            <!-- Filter by Pen -->
                            <section>
                                <h2 class="text-base font-bold text-foreground-light dark:text-foreground-dark mb-3">
                                    Filter by Pen
                                </h2>
                                <div class="flex flex-wrap gap-2">
                                    <button 
                                        v-for="pen in availablePens" 
                                        :key="pen.id" 
                                        @click="filters.pen_id = pen.id"
                                        :class="buttonClass(pen.id, 'pen_id')"
                                    >
                                        {{ pen.name }}
                                    </button>
                                </div>
                            </section>

                            <!-- Results Per Page -->
                            <section>
                                <h2 class="text-base font-bold text-foreground-light dark:text-foreground-dark mb-3">
                                    Results Per Page
                                </h2>
                                <div class="flex flex-wrap gap-2">
                                    <button 
                                        v-for="perPage in perPageOptions" 
                                        :key="perPage" 
                                        @click="filters.per_page = perPage"
                                        :class="buttonClass(perPage, 'per_page')"
                                    >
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
import { ref, reactive, computed, onMounted } from 'vue'
import { useUiStore } from '@/stores/ui'

definePageMeta({ middleware: ['auth'] })

const uiStore = useUiStore()
uiStore.setActiveMenu('records')
uiStore.setTitle('Records')
uiStore.setShowBack(false)

const { fetchApi } = useApi()
const route = useRoute()
const router = useRouter()

// Reactive data
const showFilter = ref(false)
const loading = ref(false)
const loadingMore = ref(false)
const error = ref(null)
const records = ref({
    data: [],
    meta: {},
    links: {}
})

// Track if we're in a loadMore operation to prevent URL updates
const isLoadMoreOperation = ref(false)

// Initialize filters from URL query parameters
const initializeFiltersFromUrl = () => {
    const query = route.query
  
    return {
        data_type: query.data_type || null,
        pen_id: query.pen_id || null,
        per_page: parseInt(query.per_page) || 15,
        page: parseInt(query.page) || 1
    }
}

// Filters - these will be synced with URL
const filters = reactive(initializeFiltersFromUrl())

// Static arrays
const dataTypeOptions = [
    { value: null, label: 'All Types' },
    { value: 'text', label: 'Text' },
    { value: 'number', label: 'Number' },
    { value: 'yes/no', label: 'Yes/No' }
]

const perPageOptions = [15, 30, 50, 100]

// Available pens (will be populated from records)
const availablePens = computed(() => {
    const pensMap = new Map()
    
    if (records.value.data) {
        records.value.data.forEach(record => {
            if (record.task?.pen && record.task.pen.id) {
                pensMap.set(record.task.pen.id, {
                    id: record.task.pen.id,
                    name: record.task.pen.name
                })
            }
        })
    }
    
    return [{ id: null, name: 'All Pens' }, ...Array.from(pensMap.values())]
})

// Computed properties
const hasMorePages = computed(() => {
    return records.value.meta?.current_page < records.value.meta?.last_page
})

// Update URL with current filters
const updateUrl = () => {
    // Don't update URL during loadMore operations
    if (isLoadMoreOperation.value) return;
    
    const query = {}
    
    if (filters.data_type) query.data_type = filters.data_type
    if (filters.pen_id) query.pen_id = filters.pen_id
    if (filters.per_page && filters.per_page !== 15) query.per_page = filters.per_page
    if (filters.page > 1) query.page = filters.page
    
    // Update URL without page reload
    router.replace({ query })
}

// Load records function
const loadRecords = async (loadMore = false) => {
    if (loadMore) {
        loadingMore.value = true
        isLoadMoreOperation.value = true
    } else {
        loading.value = true
        isLoadMoreOperation.value = false
        if (!loadMore) filters.page = 1 // Reset to first page when loading new filters
    }
    
    error.value = null
    
    try {
        // Build query parameters from current filters
        const queryParams = new URLSearchParams()
        
        if (filters.data_type) queryParams.append('data_type', filters.data_type)
        if (filters.pen_id) queryParams.append('pen_id', filters.pen_id)
        if (filters.per_page) queryParams.append('per_page', filters.per_page)
        if (filters.page > 1) queryParams.append('page', filters.page)
        
        const queryString = queryParams.toString()
        const url = queryString ? `/records?${queryString}` : '/records'
        
        const response = await fetchApi(url)
        
        if (loadMore) {
            // Append new records to existing ones
            records.value.data = [...records.value.data, ...response.data]
            records.value.meta = response.meta
            records.value.links = response.links
        } else {
            // Replace records with new ones
            records.value = response
        }
        
        // Always update URL to reflect current state
        updateUrl()
        
    } catch (err) {
        error.value = err.message || 'Failed to load records'
        console.error('Error loading records:', err)
    } finally {
        loading.value = false
        loadingMore.value = false
        isLoadMoreOperation.value = false
    }
}

// Load more records for pagination
const loadMore = async () => {
    if (hasMorePages.value && !loadingMore.value) {
        filters.page += 1
        await loadRecords(true)
    }
}

// Filter functions
const updateDataType = (dataType) => {
    filters.data_type = dataType
    filters.page = 1 // Reset to first page when changing data type
    loadRecords()
}

const applyFilters = () => {
    showFilter.value = false
    filters.page = 1 // Reset to first page when applying filters
    loadRecords()
}

const resetFilters = () => {
    filters.data_type = null
    filters.pen_id = null
    filters.per_page = 15
    filters.page = 1
    loadRecords()
}

const closeFilter = () => {
    showFilter.value = false
}

// UI helper functions
const buttonClass = (value, type = 'data_type') => {
    const isActive = filters[type] === value
    return `px-4 py-2 text-sm font-medium rounded-full border ${
        isActive 
            ? 'bg-primary text-white border-primary' 
            : 'bg-transparent text-muted-light dark:text-muted-dark border-border-light dark:border-border-dark hover:bg-primary/10'
    }`
}

const tabClass = (dataType) => {
    const isActive = filters.data_type === dataType
    return `${
        isActive 
            ? 'bg-primary text-white' 
            : 'bg-background-light dark:bg-primary/20 text-background-dark dark:text-background-light'
    }`
}

// Load records on client side only
onMounted(() => {
    // Only load if there are query parameters, otherwise use defaults
    if (Object.keys(route.query).length > 0) {
        Object.assign(filters, initializeFiltersFromUrl())
    }
    loadRecords()
})
</script>
<style scoped>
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