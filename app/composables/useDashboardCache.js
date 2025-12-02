// composables/useDashboardCache.js

import { useTaskStore } from '@/stores/taskStore'
import { useIndexedDB } from './useIndexedDB'
import { isCacheStale } from '@/utils/indexedDBSchema'

export const useDashboardCache = () => {
    const { saveCompleteTaskList, getCompleteTaskList } = useIndexedDB()

    const DASHBOARD_CACHE_KEY = 'dashboard_tasks_all'
    const DASHBOARD_CACHE_TTL = 5 * 60 * 1000 // 5 minutes

    /**
     * Get dashboard tasks from Pinia store first
     */
    const getDashboardTasksFromStore = () => {
        const taskStore = useTaskStore()
        
        if (taskStore.dashboardTasks && taskStore.dashboardTasks.length > 0) {
            if (taskStore.dashboardTasksTimestamp && !isCacheStale(taskStore.dashboardTasksTimestamp, DASHBOARD_CACHE_TTL)) {
                console.log('⚡ Dashboard tasks from Pinia store')
                return taskStore.dashboardTasks
            }
        }
        
        return null
    }

    /**
     * Try reading dashboard tasks from IndexedDB cache
     */
    const getDashboardTasksFromCache = async () => {
        try {
            const cached = await getCompleteTaskList(DASHBOARD_CACHE_KEY)
            
            if (!cached || !cached.tasks || !Array.isArray(cached.tasks)) {
                console.log('❌ No dashboard cache found')
                return null
            }

            // Check staleness
            if (isCacheStale(cached.timestamp, DASHBOARD_CACHE_TTL)) {
                console.log('⏰ Dashboard cache is stale')
                return null
            }

            console.log(`💾 Dashboard cache hit: ${cached.tasks.length} tasks`)
            return cached.tasks
        } catch (error) {
            console.error('Error reading dashboard cache:', error)
            return null
        }
    }

    /**
     * Try reading from the main "tasks_today_all" cache (from task index page)
     */
    const getTodayTasksFromMainCache = async () => {
        try {
            const todayCacheKey = 'tasks_today_all'
            
            const cached = await getCompleteTaskList(todayCacheKey)
            
            if (!cached || !cached.tasks || !Array.isArray(cached.tasks)) {
                console.log('❌ No tasks_today cache found')
                return null
            }

            // Check staleness
            if (isCacheStale(cached.timestamp, DASHBOARD_CACHE_TTL)) {
                console.log('⏰ Today tasks cache is stale')
                return null
            }

            console.log(`💾 Using tasks_today cache: ${cached.tasks.length} tasks`)
            
            // Only take first 5 for dashboard
            return cached.tasks.slice(0, 5)
        } catch (error) {
            console.error('Error reading tasks_today cache:', error)
            return null
        }
    }

    /**
     * Save dashboard tasks to both Pinia store and IndexedDB
     */
    const saveDashboardTasks = async (tasks) => {
        try {
            const taskStore = useTaskStore()
            
            // 1. Save to Pinia store (in-memory)
            taskStore.setDashboardTasks(tasks)
            
            // 2. Save to IndexedDB (persistent)
            const metadata = {
                scope: 'today',
                status: 'all',
                type: 'tasks',
                totalItems: tasks.length,
                loadedPages: [1],
                currentPage: 1,
                totalPages: 1,
                isComplete: true,
                lastFetched: Date.now()
            }
            
            await saveCompleteTaskList(DASHBOARD_CACHE_KEY, tasks, metadata)
            console.log(`✅ Dashboard tasks saved (${tasks.length} tasks)`)
        } catch (error) {
            console.error('Error saving dashboard tasks:', error)
        }
    }

    /**
     * Main function: Get dashboard tasks with priority fallback
     * Priority: Pinia Store → Dashboard Cache → Today Tasks Cache → API
     */
    const getDashboardTasks = async () => {
        // 1️⃣ Check Pinia store first (fastest)
        const storeData = getDashboardTasksFromStore()
        if (storeData) {
            return storeData
        }

        // 2️⃣ Check dashboard-specific cache
        const dashboardCache = await getDashboardTasksFromCache()
        if (dashboardCache) {
            // Also load into store for next time
            const taskStore = useTaskStore()
            taskStore.setDashboardTasks(dashboardCache)
            return dashboardCache
        }

        // 3️⃣ Check if we have today's tasks cached from task index page
        const todayCache = await getTodayTasksFromMainCache()
        if (todayCache) {
            // Save to dashboard cache for faster access next time
            await saveDashboardTasks(todayCache)
            return todayCache
        }

        // 4️⃣ No cache available - caller should fetch from API
        return null
    }

    /**
     * Clear dashboard cache (useful when tasks are modified)
     */
    const clearDashboardCache = async () => {
        const { deleteTaskList } = useIndexedDB()
        const taskStore = useTaskStore()
        
        // Clear from store
        taskStore.clearDashboardTasks()
        
        // Clear from IndexedDB
        await deleteTaskList(DASHBOARD_CACHE_KEY)
        
        console.log('🗑️ Dashboard cache cleared')
    }

    return {
        getDashboardTasks,
        getDashboardTasksFromCache,
        getTodayTasksFromMainCache,
        saveDashboardTasks,
        clearDashboardCache
    }
}