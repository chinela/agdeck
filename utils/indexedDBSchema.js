// app/utils/indexedDBSchema.js

export const databaseConfig = {
    name: 'TaskManagerDB',
    version: 6,
    stores: {
        task_lists: {
            keyPath: 'filterKey',
            indexes: [
                { name: 'scope', keyPath: 'scope' },
                { name: 'status', keyPath: 'status' },
                { name: 'type', keyPath: 'type' },
                { name: 'timestamp', keyPath: 'timestamp' }
            ]
        },
        cache_metadata: {
            keyPath: 'filterKey'
        },
        app_config: {
            keyPath: 'key'
        },
        // NEW: Store individual pages for better pagination control
        task_pages: {
            keyPath: 'pageKey',
            indexes: [
                { name: 'filterKey', keyPath: 'filterKey' },
                { name: 'page', keyPath: 'page' },
                { name: 'timestamp', keyPath: 'timestamp' }
            ]
        },

        // NEW: Store for individual task details
        task_details: {
            keyPath: 'taskId',
            indexes: [
                { name: 'lastAccessed', keyPath: 'lastAccessed' },
                { name: 'timestamp', keyPath: 'timestamp' }
            ]
        }
    }
}

export const STORE_NAMES = {
    TASK_LISTS: 'task_lists',
    CACHE_METADATA: 'cache_metadata',
    APP_CONFIG: 'app_config',
    TASK_PAGES: 'task_pages',
    TASK_DETAILS: 'task_details'
}

// Cache TTL configurations
export const CACHE_TTL = {
    TASK_LIST: 15 * 60 * 1000, // 15 minutes
    TASK_DETAILS: 3 * 60 * 1000, // 3 minutes
    TASK_DETAILS_MAX_ITEMS: 10 // LRU cache limit
}

// Cache key generators
export const generateCacheKey = (filter, scope = null, status = 'all') => {
    const parts = [filter]
    if (scope) parts.push(scope)
    if (status && status !== 'all') parts.push(status)
    return parts.join('_')
}

// NEW: Generate page-specific cache key
export const generatePageKey = (filter, scope = null, status = 'all', page = 1) => {
    return `${generateCacheKey(filter, scope, status)}_page_${page}`
}

export const generateMetadataKey = generateCacheKey

// Cache validation
export const isCacheStale = (timestamp, ttl = CACHE_TTL.TASK_LIST) => {
    return Date.now() - timestamp > ttl
}

// Initialize IndexedDB
export const initDB = () => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(databaseConfig.name, databaseConfig.version)

        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result)

        request.onupgradeneeded = (event) => {
            const db = event.target.result
            const { stores } = databaseConfig

            // Create or update object stores
            Object.entries(stores).forEach(([storeName, config]) => {
                if (!db.objectStoreNames.contains(storeName)) {
                    const store = db.createObjectStore(storeName, { keyPath: config.keyPath })

                    // Create indexes
                    config.indexes?.forEach(index => {
                        store.createIndex(index.name, index.keyPath, { unique: index.unique || false })
                    })
                }
            })
        }
    })
}

export const DB_NAME = databaseConfig.name