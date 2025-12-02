// stores/taskStore.js
import { defineStore } from 'pinia'
import { generateMetadataKey, isCacheStale, CACHE_TTL } from '@/utils/indexedDBSchema'

export const useTaskStore = defineStore('taskStore', {
    state: () => ({
        tasksByFilter: {},
        currentFilter: 'all',
        currentScope: null,
        currentStatus: 'all',
        currentPage: 1,
        currentPerPage: 6,
        isLoading: false,
        isLoadingMore: false,
        lastSyncTime: null,
        syncStatus: 'idle',
        isOffline: false,
        showingCachedData: false,

        // Dashboard-specific cache
        dashboardTasks: [],
        dashboardTasksTimestamp: null,

        // Task details cache in memory (for immediate access)
        taskDetails: {}, // Initialize as empty object
        currentTaskDetails: null
    }),

    getters: {
        currentFilterKey(state) {
            return generateMetadataKey(state.currentFilter, state.currentScope, state.currentStatus)
        },

        currentTasks(state) {
            const filterKey = generateMetadataKey(state.currentFilter, state.currentScope, state.currentStatus)
            const filterState = state.tasksByFilter[filterKey]
            return filterState?.tasks || []
        },

        currentMetadata(state) {
            const filterKey = generateMetadataKey(state.currentFilter, state.currentScope, state.currentStatus)
            return state.tasksByFilter[filterKey]?.metadata || null
        },

        hasMorePages(state) {
            const metadata = this.currentMetadata
            if (!metadata) return false

            const hasMoreByPage = metadata.currentPage < metadata.totalPages
            const allPagesLoaded = metadata.loadedPages?.length >= metadata.totalPages

            return hasMoreByPage && !allPagesLoaded
        },

        isCacheStale(state) {
            const metadata = this.currentMetadata
            if (!metadata) return true
            return isCacheStale(metadata.lastFetched, CACHE_TTL.TASK_LIST)
        },

        getTaskDetails: (state) => (taskId) => {
            // Safe access to taskDetails
            return state.taskDetails && state.taskDetails[taskId] ? state.taskDetails[taskId] : null
        }
    },

    actions: {
        // SAFETY WRAPPER: Ensure taskDetails is always an object
        _ensureTaskDetails() {
            if (!this.taskDetails || typeof this.taskDetails !== 'object') {
                this.taskDetails = {}
            }
            return this.taskDetails
        },

        async fetchTasks(filter = 'all', scope = null, status = 'all', page = 1, perPage = 6, forceRefresh = false) {
            const { fetchApi } = useApi()
            const { getMergedTaskList, saveCompleteTaskList, appendTasksToCompleteList, saveMetadata, getMetadata } = useIndexedDB()

            this.currentFilter = filter
            this.currentScope = scope
            this.currentStatus = status
            this.currentPerPage = perPage

            const filterKey = generateMetadataKey(filter, scope, status)
            console.log(`🔍 Fetching tasks: ${filterKey}, page ${page}, forceRefresh: ${forceRefresh}`)

            // Check if page is already in memory
            const existingMetadata = this.tasksByFilter[filterKey]?.metadata
            if (!forceRefresh && existingMetadata && existingMetadata.loadedPages?.includes(page)) {
                console.log(`📄 Page ${page} already loaded in memory: ${filterKey}`)
                this.currentPage = page
                this.showingCachedData = false
                return this._constructTaskData(filterKey)
            }

            // Try cache only if page 1 or if we're loading more
            const cachedData = await getMergedTaskList(filterKey)
            const cachedMetadata = await getMetadata(filterKey)

            const shouldUseCache = !forceRefresh &&
                cachedData &&
                cachedMetadata &&
                !isCacheStale(cachedData.timestamp) &&
                page <= Math.max(...(cachedMetadata.loadedPages || [1]))

            if (shouldUseCache) {
                console.log(`💾 Serving from IndexedDB: ${filterKey} (${cachedData.tasks.length} tasks, pages: ${cachedMetadata.loadedPages})`)
                this._loadIntoMemory(filterKey, cachedData.tasks, cachedMetadata)
                this.currentPage = page
                this.showingCachedData = true

                const maxCachedPage = Math.max(...(cachedMetadata.loadedPages || [1]))
                if (page <= maxCachedPage) {
                    return this._constructTaskData(filterKey)
                }
                console.log(`📥 Page ${page} not in cache, loading from API...`)
            }

            if (this.isOffline) {
                console.log(`📴 Offline - serving cached data if available`)
                if (cachedData && cachedMetadata) {
                    this._loadIntoMemory(filterKey, cachedData.tasks, cachedMetadata)
                    this.currentPage = page
                    this.showingCachedData = true
                    return this._constructTaskData(filterKey)
                }
                return null
            }

            try {
                this.isLoading = page === 1
                this.isLoadingMore = page > 1

                const queryParams = new URLSearchParams()
                if (scope) queryParams.append('scope', scope)
                if (status && status !== 'all') queryParams.append('status', status)
                if (perPage) queryParams.append('per_page', String(perPage))
                if (page > 1) queryParams.append('page', String(page))

                const queryString = queryParams.toString()
                const url = queryString ? `/tasks?${queryString}` : '/tasks'

                console.log(`🌐 Fetching from API: ${url}`)
                const response = await fetchApi(url)

                const metadata = {
                    totalPages: response.meta.last_page,
                    currentPage: page,
                    lastFetched: Date.now(),
                    isComplete: page >= response.meta.last_page,
                    totalItems: response.meta.total,
                    scope,
                    status,
                    type: filter,
                    loadedPages: [page]
                }

                if (page === 1) {
                    this._loadIntoMemory(filterKey, response.data, metadata)
                    await saveCompleteTaskList(filterKey, response.data, metadata)
                    console.log(`✅ Saved first page as complete dataset: ${filterKey} (${response.data.length} tasks)`)
                } else {
                    const existingTasks = this.tasksByFilter[filterKey]?.tasks || []
                    const existingTaskIds = new Set(existingTasks.map(task => task.id))
                    const uniqueNewTasks = response.data.filter(task => !existingTaskIds.has(task.id))
                    const allTasks = [...existingTasks, ...uniqueNewTasks]

                    const currentLoadedPages = this.tasksByFilter[filterKey]?.metadata?.loadedPages || []
                    const updatedLoadedPages = [...currentLoadedPages, page]
                        .filter((p, i, arr) => arr.indexOf(p) === i)
                        .sort((a, b) => a - b)

                    const updatedMetadata = {
                        ...this.tasksByFilter[filterKey]?.metadata,
                        ...metadata,
                        loadedPages: updatedLoadedPages,
                        currentPage: page,
                        totalItems: allTasks.length
                    }

                    this._loadIntoMemory(filterKey, allTasks, updatedMetadata)
                    await appendTasksToCompleteList(filterKey, uniqueNewTasks, page, updatedMetadata)
                    console.log(`📥 Appended page ${page} to: ${filterKey} (now ${allTasks.length} total tasks, pages: ${updatedLoadedPages})`)
                }

                await saveMetadata(filterKey, metadata)

                this.currentPage = page
                this.showingCachedData = false
                this.lastSyncTime = Date.now()
                this.syncStatus = 'success'

                return this._constructTaskData(filterKey)

            } catch (error) {
                console.error('Error fetching tasks from API:', error)
                this.syncStatus = 'failed'

                if (cachedData && cachedMetadata) {
                    console.log(`⚠️ API failed - serving cached data`)
                    this._loadIntoMemory(filterKey, cachedData.tasks, cachedMetadata)
                    this.currentPage = page
                    this.showingCachedData = true
                    return this._constructTaskData(filterKey)
                }

                throw error
            } finally {
                this.isLoading = false
                this.isLoadingMore = false
            }
        },

        async loadMoreTasks() {
            if (!this.hasMorePages || this.isLoadingMore) {
                console.log(`🚫 Cannot load more: hasMorePages=${this.hasMorePages}, isLoadingMore=${this.isLoadingMore}`)
                return
            }

            const nextPage = this.currentPage + 1
            console.log(`⬇️ Loading more tasks: page ${nextPage}`)

            try {
                await this.fetchTasks(
                    this.currentFilter,
                    this.currentScope,
                    this.currentStatus,
                    nextPage,
                    this.currentPerPage,
                    false
                )
            } catch (error) {
                console.error('Error loading more tasks:', error)
            }
        },

        async invalidateCache(filterKey) {
            const { deleteTaskList, clearAllTaskLists, clearAllMetadata } = useIndexedDB()

            if (filterKey) {
                console.log(`🗑️ Invalidating cache for: ${filterKey}`)
                delete this.tasksByFilter[filterKey]
                await deleteTaskList(filterKey)
            } else {
                console.log(`💥 Invalidating all caches`)
                this.tasksByFilter = {}
                await clearAllTaskLists()
                await clearAllMetadata()
            }
        },

        async refreshAllData() {
            this.syncStatus = 'syncing'
            await this.invalidateCache()

            await this.fetchTasks(
                this.currentFilter,
                this.currentScope,
                this.currentStatus,
                1,
                this.currentPerPage,
                true
            )
        },

        async backgroundSync() {
            if (this.isOffline || this.syncStatus === 'syncing') return

            console.log('🔄 Starting background sync...')
            this.syncStatus = 'syncing'

            try {
                const filters = Object.keys(this.tasksByFilter)

                for (const filterKey of filters) {
                    const metadata = this.tasksByFilter[filterKey]?.metadata
                    if (!metadata) continue

                    if (isCacheStale(metadata.lastFetched)) {
                        console.log(`🔄 Syncing stale filter: ${filterKey}`)
                        const [filter, scope, status] = this._parseFilterKey(filterKey)
                        await this.fetchTasks(filter, scope, status, 1, this.currentPerPage, true)
                    }
                }

                this.syncStatus = 'success'
                this.lastSyncTime = Date.now()
                console.log('✅ Background sync complete')

            } catch (error) {
                console.error('Background sync failed:', error)
                this.syncStatus = 'failed'
            }
        },

        _loadIntoMemory(filterKey, tasks, metadata) {
            if (!this.tasksByFilter[filterKey]) {
                this.tasksByFilter[filterKey] = { tasks: [], metadata: null }
            }
            this.tasksByFilter[filterKey].tasks = tasks
            this.tasksByFilter[filterKey].metadata = metadata
        },

        _constructTaskData(filterKey) {
            const filterState = this.tasksByFilter[filterKey]
            if (!filterState) return null

            const tasks = filterState.tasks
            const metadata = filterState.metadata
            if (!metadata) return null

            return {
                data: tasks,
                meta: {
                    current_page: metadata.currentPage,
                    last_page: metadata.totalPages,
                    total: metadata.totalItems,
                    per_page: this.currentPerPage
                },
                links: {}
            }
        },

        _parseFilterKey(filterKey) {
            const parts = filterKey.split('_')
            const filter = parts[0]
            const scope = parts.length > 2 ? parts[1] : null
            const status = parts.length > 2 ? parts[2] : parts[1]
            return [filter, scope, status]
        },

        setOfflineStatus(isOffline) {
            this.isOffline = isOffline
        },

        // Dashboard tasks management
        setDashboardTasks(tasks) {
            this.dashboardTasks = tasks
            this.dashboardTasksTimestamp = Date.now()
            console.log(`📋 Dashboard tasks set in store: ${tasks.length}`)
        },

        clearDashboardTasks() {
            this.dashboardTasks = []
            this.dashboardTasksTimestamp = null
        },

        async fetchTaskDetails(taskId, forceRefresh = false) {
            const { fetchApi } = useApi()
            const { getTaskDetails, saveTaskDetails } = useIndexedDB()

            console.log(`🔍 Fetching task details: ${taskId}, forceRefresh: ${forceRefresh}`)

            // Use the safety wrapper to ensure taskDetails is an object
            const taskDetails = this._ensureTaskDetails()

            // Check memory cache first
            if (!forceRefresh && taskDetails[taskId]) {
                const memoryCached = taskDetails[taskId]
                if (!isCacheStale(memoryCached.timestamp, CACHE_TTL.TASK_DETAILS)) {
                    console.log(`💾 Serving from memory cache: ${taskId}`)
                    this.currentTaskDetails = memoryCached.data
                    this.showingCachedData = false // Memory cache is considered fresh
                    return memoryCached.data
                }
            }

            // Check IndexedDB cache
            if (!forceRefresh) {
                const dbCached = await getTaskDetails(taskId)
                if (dbCached && !isCacheStale(dbCached.timestamp, CACHE_TTL.TASK_DETAILS)) {
                    console.log(`💾 Serving from IndexedDB cache: ${taskId}`)

                    // Update memory cache using safety wrapper
                    this._ensureTaskDetails()[taskId] = {
                        data: dbCached.data,
                        timestamp: dbCached.timestamp
                    }
                    this.currentTaskDetails = dbCached.data
                    this.showingCachedData = false // IndexedDB cache is considered fresh
                    return dbCached.data
                }
            }

            if (this.isOffline) {
                console.log(`📴 Offline - serving cached task details if available`)
                // Try to get any available cached version (even if stale)
                const dbCached = await getTaskDetails(taskId)
                if (dbCached) {
                    // Update memory cache using safety wrapper
                    this._ensureTaskDetails()[taskId] = {
                        data: dbCached.data,
                        timestamp: dbCached.timestamp
                    }
                    this.currentTaskDetails = dbCached.data
                    this.showingCachedData = true // Mark as cached data when offline
                    return dbCached.data
                }
                throw new Error('Unable to retrieve task details. Try again when online.')
            }

            try {
                this.isLoading = true
                console.log(`🌐 Fetching task details from API: ${taskId}`)

                const response = await fetchApi(`/tasks/${taskId}`)

                if (response.success) {
                    const taskData = response.data
                    const timestamp = Date.now()

                    // Update memory cache using safety wrapper
                    this._ensureTaskDetails()[taskId] = {
                        data: taskData,
                        timestamp
                    }
                    this.currentTaskDetails = taskData
                    this.showingCachedData = false

                    // Save to IndexedDB (will enforce LRU limit automatically)
                    await saveTaskDetails(taskId, taskData)

                    console.log(`✅ Saved task details to cache: ${taskId}`)
                    return taskData
                } else {
                    throw new Error(response.message || 'Failed to fetch task details')
                }

            } catch (error) {
                console.error('Error fetching task details:', error)

                // Fallback to cached data if available
                const dbCached = await getTaskDetails(taskId)
                if (dbCached) {
                    console.log(`⚠️ API failed - serving cached task details`)
                    // Update memory cache using safety wrapper
                    this._ensureTaskDetails()[taskId] = {
                        data: dbCached.data,
                        timestamp: dbCached.timestamp
                    }
                    this.currentTaskDetails = dbCached.data
                    this.showingCachedData = true
                    return dbCached.data
                }

                throw error
            } finally {
                this.isLoading = false
            }
        },

        async invalidateTaskDetailsCache(taskId = null) {
            const { deleteTaskDetails, clearAllTaskDetails } = useIndexedDB()

            // Use safety wrapper to ensure taskDetails is an object
            const taskDetails = this._ensureTaskDetails()

            if (taskId) {
                console.log(`🗑️ Invalidating task details cache: ${taskId}`)
                delete taskDetails[taskId]
                await deleteTaskDetails(taskId)

                if (this.currentTaskDetails?.id === taskId) {
                    this.currentTaskDetails = null
                }
            } else {
                console.log(`💥 Invalidating all task details caches`)
                this.taskDetails = {} // Reset to empty object
                this.currentTaskDetails = null
                await clearAllTaskDetails()
            }
        },

        // Call this when a task is updated to refresh the cache
        async refreshTaskDetails(taskId) {
            await this.invalidateTaskDetailsCache(taskId)
            return await this.fetchTaskDetails(taskId, true)
        },

        // Clear task details from memory (useful for memory management)
        clearTaskDetailsFromMemory(taskId = null) {
            // Use safety wrapper to ensure taskDetails is an object
            const taskDetails = this._ensureTaskDetails()

            if (taskId) {
                delete taskDetails[taskId]
                if (this.currentTaskDetails?.id === taskId) {
                    this.currentTaskDetails = null
                }
                console.log(`🧹 Cleared task details from memory: ${taskId}`)
            } else {
                this.taskDetails = {} // Reset to empty object
                this.currentTaskDetails = null
                console.log('🧹 Cleared all task details from memory')
            }
        }
    }
})