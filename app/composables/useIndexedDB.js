// app/composables/useIndexedDB.js
import { initDB, STORE_NAMES, generatePageKey, CACHE_TTL } from '@/utils/indexedDBSchema'

export const useIndexedDB = () => {
    let dbInstance = null

    const getDB = async () => {
        if (dbInstance) return dbInstance
        dbInstance = await initDB()
        return dbInstance
    }

    // ===========================================
    // UTILITY FUNCTIONS
    // ===========================================

    const checkStoreExists = (db, storeName) => {
        return db.objectStoreNames.contains(storeName)
    }

    // Check if cache is stale based on timestamp and TTL (default 15 min)
    const isCacheStale = (timestamp, ttl = 15 * 60 * 1000) => {
        if (!timestamp) return true
        return Date.now() - timestamp > ttl
    }

    // ===========================================
    // TASK DETAILS OPERATIONS (LRU Cache) - MOVED TO TOP
    // ===========================================

    const getTaskDetails = async (taskId) => {
        try {
            const db = await getDB()

            // Check if store exists before using it
            if (!checkStoreExists(db, STORE_NAMES.TASK_DETAILS)) {
                console.warn('Task details store not available')
                return null
            }

            const tx = db.transaction([STORE_NAMES.TASK_DETAILS], 'readwrite')
            const store = tx.objectStore(STORE_NAMES.TASK_DETAILS)

            const taskDetails = await new Promise((resolve, reject) => {
                const request = store.get(taskId)
                request.onsuccess = () => resolve(request.result || null)
                request.onerror = () => reject(request.error)
            })

            if (taskDetails) {
                // Update last accessed timestamp
                taskDetails.lastAccessed = Date.now()
                await new Promise((resolve, reject) => {
                    const request = store.put(taskDetails)
                    request.onsuccess = () => resolve()
                    request.onerror = () => reject(request.error)
                })

                console.log(`📖 Retrieved task details from cache: ${taskId}`)
            }

            return taskDetails
        } catch (error) {
            console.warn('Error getting task details from IndexedDB:', error)
            return null
        }
    }

    const enforceLRULimit = async (store) => {
        try {
            // Get all task details sorted by lastAccessed (oldest first)
            const allDetails = await new Promise((resolve, reject) => {
                const request = store.index('lastAccessed').getAll()
                request.onsuccess = () => resolve(request.result || [])
                request.onerror = () => reject(request.error)
            })

            // Remove oldest items if over limit
            if (allDetails.length >= CACHE_TTL.TASK_DETAILS_MAX_ITEMS) {
                const itemsToRemove = allDetails.slice(0, allDetails.length - CACHE_TTL.TASK_DETAILS_MAX_ITEMS + 1)

                for (const item of itemsToRemove) {
                    await new Promise((resolve, reject) => {
                        const request = store.delete(item.taskId)
                        request.onsuccess = () => resolve()
                        request.onerror = () => reject(request.error)
                    })
                    console.log(`🧹 Removed old task details from cache: ${item.taskId}`)
                }
            }
        } catch (error) {
            console.warn('Error enforcing LRU limit:', error)
        }
    }

    const saveTaskDetails = async (taskId, taskData) => {
        try {
            const db = await getDB()

            // Check if store exists before using it
            if (!checkStoreExists(db, STORE_NAMES.TASK_DETAILS)) {
                console.warn('Task details store not available - skipping save')
                return
            }

            const tx = db.transaction([STORE_NAMES.TASK_DETAILS], 'readwrite')
            const store = tx.objectStore(STORE_NAMES.TASK_DETAILS)

            // First, enforce LRU limit
            await enforceLRULimit(store)

            const taskDetails = {
                taskId,
                data: taskData,
                timestamp: Date.now(),
                lastAccessed: Date.now()
            }

            await new Promise((resolve, reject) => {
                const request = store.put(taskDetails)
                request.onsuccess = () => resolve()
                request.onerror = () => reject(request.error)
            })

            console.log(`✅ Saved task details: ${taskId}`)
        } catch (error) {
            console.warn('Error saving task details:', error)
            // Don't throw error - just log it
        }
    }

    const deleteTaskDetails = async (taskId) => {
        try {
            const db = await getDB()
            
            // Check if store exists before using it
            if (!checkStoreExists(db, STORE_NAMES.TASK_DETAILS)) {
                console.warn('Task details store not available - skipping delete')
                return
            }
            
            const tx = db.transaction([STORE_NAMES.TASK_DETAILS], 'readwrite')
            const store = tx.objectStore(STORE_NAMES.TASK_DETAILS)

            await new Promise((resolve, reject) => {
                const request = store.delete(taskId)
                request.onsuccess = () => resolve()
                request.onerror = () => reject(request.error)
            })

            console.log(`🗑️ Deleted task details: ${taskId}`)
        } catch (error) {
            console.error('Error deleting task details:', error)
            throw error
        }
    }

    const clearAllTaskDetails = async () => {
        try {
            const db = await getDB()
            
            // Check if store exists before using it
            if (!checkStoreExists(db, STORE_NAMES.TASK_DETAILS)) {
                console.warn('Task details store not available - skipping clear')
                return
            }
            
            const tx = db.transaction([STORE_NAMES.TASK_DETAILS], 'readwrite')
            const store = tx.objectStore(STORE_NAMES.TASK_DETAILS)

            await new Promise((resolve, reject) => {
                const request = store.clear()
                request.onsuccess = () => resolve()
                request.onerror = () => reject(request.error)
            })

            console.log('🗑️ Cleared all task details')
        } catch (error) {
            console.error('Error clearing task details:', error)
            throw error
        }
    }

    // ===========================================
    // REST OF YOUR EXISTING CODE (unchanged)
    // ===========================================

    // Retrieve cached task list (tries full list first, then merged)
    const getTaskList = async (filterKey) => {
        try {
            const cached = await getCompleteTaskList(filterKey)
            if (cached && !isCacheStale(cached.timestamp)) {
                console.log(`📦 Loaded task list from cache: ${filterKey}`)
                return cached
            }

            // If complete list missing or stale, try merging pages
            const merged = await getMergedTaskList(filterKey)
            if (merged && !isCacheStale(merged.timestamp)) {
                console.log(`📦 Loaded merged task list: ${filterKey}`)
                return merged
            }

            console.log(`⚠️ No valid cache found for: ${filterKey}`)
            return null
        } catch (error) {
            console.error('Error retrieving cached task list:', error)
            return null
        }
    }

    // Automatically clear stale cached entries
    const clearOldCaches = async (ttl = 15 * 60 * 1000) => {
        try {
            const db = await getDB()
            const tx = db.transaction([STORE_NAMES.TASK_LISTS], 'readwrite')
            const store = tx.objectStore(STORE_NAMES.TASK_LISTS)
            const request = store.openCursor()

            return await new Promise((resolve) => {
                let clearedCount = 0
                request.onsuccess = (event) => {
                    const cursor = event.target.result
                    if (cursor) {
                        const record = cursor.value
                        if (isCacheStale(record.timestamp, ttl)) {
                            store.delete(cursor.primaryKey)
                            clearedCount++
                        }
                        cursor.continue()
                    } else {
                        console.log(`🧹 Cleared ${clearedCount} stale cache entries`)
                        resolve()
                    }
                }
            })
        } catch (error) {
            console.error('Error clearing old caches:', error)
        }
    }

    // ===========================================
    // COMPLETE TASK LIST OPERATIONS
    // ===========================================

    const saveCompleteTaskList = async (filterKey, tasks, metadata) => {
        try {
            const db = await getDB()
            const tx = db.transaction([STORE_NAMES.TASK_LISTS], 'readwrite')
            const store = tx.objectStore(STORE_NAMES.TASK_LISTS)

            const taskListData = {
                filterKey,
                tasks: tasks,
                metadata: {
                    ...metadata,
                    totalItems: tasks.length,
                    lastFetched: Date.now(),
                    loadedPages: metadata.loadedPages || [1]
                },
                timestamp: Date.now(),
                scope: metadata.scope || null,
                status: metadata.status || 'all',
                type: metadata.type || 'tasks'
            }

            await new Promise((resolve, reject) => {
                const request = store.put(taskListData)
                request.onsuccess = () => resolve()
                request.onerror = () => reject(request.error)
            })

            console.log(`✅ Saved complete task list: ${filterKey} (${tasks.length} tasks, pages: ${taskListData.metadata.loadedPages})`)
        } catch (error) {
            console.error('Error saving complete task list:', error)
            throw error
        }
    }

    const getCompleteTaskList = async (filterKey) => {
        try {
            const db = await getDB()
            const tx = db.transaction([STORE_NAMES.TASK_LISTS], 'readonly')
            const store = tx.objectStore(STORE_NAMES.TASK_LISTS)

            return await new Promise((resolve, reject) => {
                const request = store.get(filterKey)
                request.onsuccess = () => resolve(request.result || null)
                request.onerror = () => reject(request.error)
            })
        } catch (error) {
            console.error('Error getting complete task list:', error)
            return null
        }
    }

    // ===========================================
    // INDIVIDUAL PAGE OPERATIONS (For Load More)
    // ===========================================

    const saveTaskPage = async (filterKey, page, tasks, metadata) => {
        try {
            const db = await getDB()
            const tx = db.transaction([STORE_NAMES.TASK_PAGES], 'readwrite')
            const store = tx.objectStore(STORE_NAMES.TASK_PAGES)

            // Extract type, scope, status from filterKey or metadata
            const type = metadata.type || 'tasks'
            const scope = metadata.scope || null
            const status = metadata.status || 'all'

            const pageData = {
                pageKey: generatePageKey(type, scope, status, page),
                filterKey,
                page,
                tasks,
                timestamp: Date.now(),
                metadata: {
                    ...metadata,
                    page,
                    loadedAt: Date.now()
                }
            }

            await new Promise((resolve, reject) => {
                const request = store.put(pageData)
                request.onsuccess = () => resolve()
                request.onerror = () => reject(request.error)
            })

            console.log(`✅ Saved page ${page} for: ${filterKey} (${tasks.length} tasks)`)
        } catch (error) {
            console.error('Error saving task page:', error)
            throw error
        }
    }

    const getTaskPage = async (filterKey, page) => {
        try {
            const db = await getDB()
            const tx = db.transaction([STORE_NAMES.TASK_PAGES], 'readonly')
            const store = tx.objectStore(STORE_NAMES.TASK_PAGES)

            // Parse filterKey to get components
            const parts = filterKey.split('_')
            const type = parts[0] || 'tasks'
            const scope = parts.length > 2 ? parts[1] : null
            const status = parts.length > 2 ? parts[2] : (parts[1] || 'all')

            const pageKey = generatePageKey(type, scope, status, page)

            return await new Promise((resolve, reject) => {
                const request = store.get(pageKey)
                request.onsuccess = () => resolve(request.result || null)
                request.onerror = () => reject(request.error)
            })
        } catch (error) {
            console.error('Error getting task page:', error)
            return null
        }
    }

    const getAllPagesForFilter = async (filterKey) => {
        try {
            const db = await getDB()
            const tx = db.transaction([STORE_NAMES.TASK_PAGES], 'readonly')
            const store = tx.objectStore(STORE_NAMES.TASK_PAGES)
            const index = store.index('filterKey')

            return await new Promise((resolve, reject) => {
                const request = index.getAll(filterKey)
                request.onsuccess = () => resolve(request.result || [])
                request.onerror = () => reject(request.error)
            })
        } catch (error) {
            console.error('Error getting all pages for filter:', error)
            return []
        }
    }

    // ===========================================
    // SMART TASK LIST MANAGEMENT
    // ===========================================

    const getMergedTaskList = async (filterKey) => {
        try {
            // First try to get complete list
            const completeList = await getCompleteTaskList(filterKey)
            if (completeList && completeList.tasks && completeList.tasks.length > 0) {
                console.log(`📦 Serving complete list from cache: ${filterKey}`)
                return completeList
            }

            // If no complete list, merge all individual pages
            const allPages = await getAllPagesForFilter(filterKey)
            if (allPages.length === 0) {
                return null
            }

            // Sort pages by page number and merge tasks
            const sortedPages = allPages.sort((a, b) => a.page - b.page)
            const mergedTasks = sortedPages.flatMap(page => page.tasks || [])

            // Get metadata from the first page (assuming all pages have same base metadata)
            const firstPage = sortedPages[0]
            const loadedPages = sortedPages.map(p => p.page)

            const mergedData = {
                filterKey,
                tasks: mergedTasks,
                metadata: {
                    ...firstPage.metadata,
                    loadedPages,
                    totalItems: mergedTasks.length,
                    lastFetched: Math.max(...sortedPages.map(p => p.timestamp))
                },
                timestamp: Math.max(...sortedPages.map(p => p.timestamp)),
                scope: firstPage.metadata.scope,
                status: firstPage.metadata.status,
                type: firstPage.metadata.type
            }

            console.log(`🔗 Merged ${sortedPages.length} pages for: ${filterKey} (${mergedTasks.length} tasks)`)

            // Save as complete list for future use
            await saveCompleteTaskList(filterKey, mergedTasks, mergedData.metadata)

            return mergedData
        } catch (error) {
            console.error('Error merging task list:', error)
            return null
        }
    }

    const appendTasksToCompleteList = async (filterKey, newTasks, newPage, updatedMetadata) => {
        try {
            // Get existing complete list
            const existingList = await getCompleteTaskList(filterKey)

            if (!existingList) {
                // If no existing list, create new one
                const metadata = {
                    ...updatedMetadata,
                    loadedPages: [newPage],
                    totalItems: newTasks.length
                }
                await saveCompleteTaskList(filterKey, newTasks, metadata)
                await saveTaskPage(filterKey, newPage, newTasks, updatedMetadata)
                return { tasks: newTasks, metadata }
            }

            // Merge tasks, avoiding duplicates
            const existingTasks = existingList.tasks || []
            const existingTaskIds = new Set(existingTasks.map(task => task.id))
            const uniqueNewTasks = newTasks.filter(task => !existingTaskIds.has(task.id))
            const mergedTasks = [...existingTasks, ...uniqueNewTasks]

            // Update loaded pages
            const loadedPages = [...(existingList.metadata.loadedPages || []), newPage]
                .filter((page, index, array) => array.indexOf(page) === index)
                .sort((a, b) => a - b)

            // Merge metadata properly
            const mergedMetadata = {
                ...existingList.metadata,
                ...updatedMetadata,
                loadedPages,
                totalItems: mergedTasks.length,
                lastFetched: Date.now()
            }

            // Save updated complete list
            await saveCompleteTaskList(filterKey, mergedTasks, mergedMetadata)

            // Also save individual page
            await saveTaskPage(filterKey, newPage, newTasks, updatedMetadata)

            console.log(`📥 Appended page ${newPage} to: ${filterKey} (now ${mergedTasks.length} total tasks, pages: ${loadedPages})`)

            return { tasks: mergedTasks, metadata: mergedMetadata }

        } catch (error) {
            console.error('Error appending tasks to complete list:', error)
            throw error
        }
    }

    // ===========================================
    // CACHE METADATA OPERATIONS
    // ===========================================

    const saveMetadata = async (filterKey, metadata) => {
        try {
            const db = await getDB()
            const tx = db.transaction([STORE_NAMES.CACHE_METADATA], 'readwrite')
            const store = tx.objectStore(STORE_NAMES.CACHE_METADATA)

            const data = {
                filterKey,
                ...metadata,
                lastFetched: Date.now()
            }

            await new Promise((resolve, reject) => {
                const request = store.put(data)
                request.onsuccess = () => resolve()
                request.onerror = () => reject(request.error)
            })

            console.log(`📊 Updated metadata for: ${filterKey}`)
        } catch (error) {
            console.error('Error saving metadata:', error)
            throw error
        }
    }

    const getMetadata = async (filterKey) => {
        try {
            const db = await getDB()
            const tx = db.transaction([STORE_NAMES.CACHE_METADATA], 'readonly')
            const store = tx.objectStore(STORE_NAMES.CACHE_METADATA)

            return await new Promise((resolve, reject) => {
                const request = store.get(filterKey)
                request.onsuccess = () => resolve(request.result || null)
                request.onerror = () => reject(request.error)
            })
        } catch (error) {
            console.error('Error getting metadata:', error)
            return null
        }
    }

    // ===========================================
    // CLEANUP OPERATIONS
    // ===========================================

    const deleteTaskList = async (filterKey) => {
        try {
            const db = await getDB()

            // Delete complete list
            const tx1 = db.transaction([STORE_NAMES.TASK_LISTS], 'readwrite')
            const store1 = tx1.objectStore(STORE_NAMES.TASK_LISTS)
            await new Promise((resolve, reject) => {
                const request = store1.delete(filterKey)
                request.onsuccess = () => resolve()
                request.onerror = () => reject(request.error)
            })

            // Delete all pages for this filter
            const tx2 = db.transaction([STORE_NAMES.TASK_PAGES], 'readwrite')
            const store2 = tx2.objectStore(STORE_NAMES.TASK_PAGES)
            const index = store2.index('filterKey')
            const pages = await new Promise((resolve, reject) => {
                const request = index.getAll(filterKey)
                request.onsuccess = () => resolve(request.result || [])
                request.onerror = () => reject(request.error)
            })

            for (const page of pages) {
                await new Promise((resolve, reject) => {
                    const request = store2.delete(page.pageKey)
                    request.onsuccess = () => resolve()
                    request.onerror = () => reject(request.error)
                })
            }

            // Delete metadata
            const tx3 = db.transaction([STORE_NAMES.CACHE_METADATA], 'readwrite')
            const store3 = tx3.objectStore(STORE_NAMES.CACHE_METADATA)
            await new Promise((resolve, reject) => {
                const request = store3.delete(filterKey)
                request.onsuccess = () => resolve()
                request.onerror = () => reject(request.error)
            })

            console.log(`🗑️ Completely deleted: ${filterKey}`)
        } catch (error) {
            console.error('Error deleting task list:', error)
            throw error
        }
    }

    const clearAllTaskLists = async () => {
        try {
            const db = await getDB()

            const stores = [STORE_NAMES.TASK_LISTS, STORE_NAMES.TASK_PAGES, STORE_NAMES.CACHE_METADATA, STORE_NAMES.TASK_DETAILS]

            for (const storeName of stores) {
                // Check if store exists before trying to clear it
                if (!checkStoreExists(db, storeName)) {
                    console.warn(`Store ${storeName} not found, skipping clear`)
                    continue
                }
                
                const tx = db.transaction([storeName], 'readwrite')
                const store = tx.objectStore(storeName)
                await new Promise((resolve, reject) => {
                    const request = store.clear()
                    request.onsuccess = () => resolve()
                    request.onerror = () => reject(request.error)
                })
            }

            console.log('🗑️ Cleared all task data')
        } catch (error) {
            console.error('Error clearing all task lists:', error)
            throw error
        }
    }

    const clearAllMetadata = async () => {
        try {
            const db = await getDB()
            const tx = db.transaction([STORE_NAMES.CACHE_METADATA], 'readwrite')
            const store = tx.objectStore(STORE_NAMES.CACHE_METADATA)

            await new Promise((resolve, reject) => {
                const request = store.clear()
                request.onsuccess = () => resolve()
                request.onerror = () => reject(request.error)
            })

            console.log('🗑️ Cleared all metadata')
        } catch (error) {
            console.error('Error clearing metadata:', error)
            throw error
        }
    }

    // ===========================================
    // UNIVERSAL SAVE HANDLER (COMPATIBILITY)
    // ===========================================

    const saveTaskList = async (filterKey, tasks, metadata = {}) => {
        try {
            // Decide if it's a full list or a paginated batch
            const isCompleteList = !metadata.page || metadata.page === 1 || metadata.isComplete

            if (isCompleteList) {
                await saveCompleteTaskList(filterKey, tasks, metadata)
                console.log(`💾 Saved complete task list via saveTaskList: ${filterKey}`)
            } else {
                const page = metadata.page || 1
                await saveTaskPage(filterKey, page, tasks, metadata)
                console.log(`💾 Saved page ${page} via saveTaskList: ${filterKey}`)
            }
        } catch (error) {
            console.error('Error saving task list:', error)
            throw error
        }
    }

    return {
        // Complete list operations
        saveCompleteTaskList,
        getCompleteTaskList,
        getMergedTaskList,
        appendTasksToCompleteList,

        // Page operations
        saveTaskPage,
        getTaskPage,
        getAllPagesForFilter,
        saveTaskList,

        // Metadata operations
        saveMetadata,
        getMetadata,

        // Cleanup operations
        deleteTaskList,
        clearAllTaskLists,
        clearAllMetadata,

        // Utility helpers
        getTaskList,
        isCacheStale,
        clearOldCaches,

        // Task details operations
        saveTaskDetails,
        getTaskDetails,
        deleteTaskDetails,
        clearAllTaskDetails
    }
}