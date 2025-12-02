// composables/useDashboardData.js

import { ref } from 'vue'
import { useDashboardCache } from './useDashboardCache'

export const useDashboardData = () => {
    const loadingMetrics = ref(true)
    const loadingTasks = ref(true)
    const metrics = ref({
        overdue_count: 0,
        today_count: 0,
        upcoming_count: 0,
        completed_today: 0
    })
    const todayTasks = ref([])

    const { fetchApi } = useApi()
    const { getDashboardTasks, saveDashboardTasks } = useDashboardCache()

    /**
     * Fetch dashboard metrics (always fresh - not cached)
     * Metrics change frequently and are lightweight, so always fetch fresh
     */
    const loadMetrics = async () => {
        loadingMetrics.value = true
        try {
            const response = await fetchApi('/tasks/metrics')
            metrics.value = response.data
            console.log('📊 Metrics loaded:', response.data)
        } catch (error) {
            console.error('Error loading metrics:', error)
            // Graceful fallback
            metrics.value = {
                overdue_count: 0,
                today_count: 0,
                upcoming_count: 0,
                completed_today: 0
            }
        } finally {
            loadingMetrics.value = false
        }
    }

    /**
     * Load today's tasks with smart caching
     * Priority: Pinia Store → Dashboard Cache → Today Tasks Cache → API
     */
    const loadTodayTasks = async () => {
        loadingTasks.value = true

        try {
            // Try to get from cache (checks all cache levels)
            const cachedTasks = await getDashboardTasks()

            if (cachedTasks && cachedTasks.length > 0) {
                todayTasks.value = cachedTasks
                loadingTasks.value = false
                console.log(`✅ Dashboard tasks loaded from cache: ${cachedTasks.length}`)
                return
            }

            // No cache available - fetch from API
            console.log('🌐 Fetching today tasks from API')
            const response = await fetchApi('/tasks?scope=today&per_page=5')
            
            if (response && response.data) {
                todayTasks.value = response.data

                // Save to cache (both store and IndexedDB)
                await saveDashboardTasks(response.data)
                console.log(`✅ Fetched and saved ${response.data.length} tasks to dashboard cache`)
            } else {
                todayTasks.value = []
                console.log('⚠️ No tasks returned from API')
            }
        } catch (error) {
            console.error('Error loading today tasks:', error)
            todayTasks.value = []
        } finally {
            loadingTasks.value = false
        }
    }

    /**
     * Force refresh all dashboard data (clear cache and re-fetch)
     */
    const refreshDashboardData = async () => {
        await Promise.all([
            loadMetrics(),
            loadTodayTasks()
        ])
    }

    /**
     * Force refresh only tasks (useful after task modification)
     */
    const refreshTasks = async () => {
        const { clearDashboardCache } = useDashboardCache()
        await clearDashboardCache()
        await loadTodayTasks()
    }

    return {
        loadingMetrics,
        loadingTasks,
        metrics,
        todayTasks,
        loadMetrics,
        loadTodayTasks,
        refreshDashboardData,
        refreshTasks
    }
}