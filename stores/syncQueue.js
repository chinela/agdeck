// stores/syncQueue.js
import { defineStore } from 'pinia'
import { useTaskStore } from './taskStore'

export const useSyncQueueStore = defineStore('syncQueue', {
    state: () => ({
        queue: [],
        syncing: false,
        isOffline: false,
        maxRetries: 0,
    }),

    getters: {
        hasPendingOperations: (state) => state.queue.length > 0,
        pendingCount: (state) => state.queue.length
    },

    actions: {
        addRecordToQueue(taskId, indicators, operationType = 'create_record') {
            const $toast = useToast()

            // ⭐ Check if there's already a pending record for this task
            const existingIndex = this.queue.findIndex(
                op => op.taskId === taskId && op.type === operationType
            )

            const operationId = `${operationType}_${taskId}_${Date.now()}`

            const queueItem = {
                id: operationId,
                type: operationType,
                taskId,
                data: { indicators },
                endpoint: `/records/${taskId}`,
                method: 'POST',
                timestamp: Date.now(),
                status: 'pending',
                retryCount: 0,
            }

            if (existingIndex !== -1) {
                // ⭐ Replace the existing record with the new one
                this.queue[existingIndex] = queueItem
                
                $toast.info({
                    title: "Record Updated",
                    message: "Previous record replaced with new data.",
                    position: "topCenter",
                })
                
                console.log(`🔄 Replaced existing queue item for task ${taskId}`)
            } else {
                // ⭐ Add new record to queue
                this.queue.push(queueItem)
                
                $toast.success({
                    title: "Success",
                    message: "Record will submit when you are online.",
                    position: "topCenter",
                })
                
                console.log(`➕ Added new queue item for task ${taskId}`)
            }

            this._saveQueueToStorage()
            return operationId
        },

        removeFromQueue(operationId) {
            const operation = this.queue.find(op => op.id === operationId)
            
            this.queue = this.queue.filter(op => op.id !== operationId)
            this._saveQueueToStorage()

            console.log(`✅ Removed completed operation from queue: ${operationId}`)
            
            // Only show toast for individual completions, not during batch processing
            if (!this.syncing) {
                const $toast = useToast()
                $toast.success({
                    title: "Synced",
                    message: "Record synced successfully.",
                    position: "topCenter",
                })
            }
        },

        markAsFailed(operationId, error) {
            const $toast = useToast()
            const operation = this.queue.find(op => op.id === operationId)
            if (!operation) return

            operation.status = 'failed'
            operation.error = error
            operation.retryCount++
            this._saveQueueToStorage()

            // Failed but still under retry limit
            if (operation.retryCount < this.maxRetries) {
                $toast.error({
                    title: "Sync Failed",
                    message: `Retrying (${operation.retryCount}/${this.maxRetries})...`,
                    position: "topCenter",
                })
            }
        },

        async processQueue() {
            const $toast = useToast()

            if (this.syncing || this.queue.length === 0) return

            this.syncing = true

            const queueLength = this.queue.length
            console.log(`🔄 Starting sync process for ${queueLength} item(s)...`)

            $toast.info({
                title: "Sync Started",
                message: `Processing ${queueLength} queued item(s)...`,
                position: "topCenter",
            })

            const pendingOps = this.queue.filter(
                op => op.status === 'pending' || op.status === 'failed'
            )

            let successCount = 0
            let failedCount = 0
            const syncedTaskIds = new Set() // Track which tasks were synced

            for (const operation of pendingOps) {
                try {
                    operation.status = 'syncing'
                    await this._executeOperation(operation)

                    // ⭐ Remove successfully synced operation
                    this.removeFromQueue(operation.id)
                    successCount++
                    
                    // Track the task ID for refresh
                    if (operation.taskId) {
                        syncedTaskIds.add(operation.taskId)
                    }

                } catch (error) {
                    // ⭐ If retry is allowed → mark for retry
                    if (operation.retryCount < this.maxRetries) {
                        this.markAsFailed(operation.id, error.message)
                        failedCount++
                    } 
                    else {
                        // ⭐ Max retries reached → delete record
                        const opId = operation.id
                        this.queue = this.queue.filter(op => op.id !== opId)
                        this._saveQueueToStorage()
                        failedCount++

                        $toast.error({
                            title: "Record Removed",
                            message: "Max retries reached. Record deleted from queue.",
                            position: "topCenter"
                        })
                    }
                }
            }

            this.syncing = false

            // ⭐ Refresh task details for all successfully synced tasks
            if (syncedTaskIds.size > 0) {
                const taskStore = useTaskStore()
                console.log(`🔄 Refreshing ${syncedTaskIds.size} task detail(s) after sync`)
                
                for (const taskId of syncedTaskIds) {
                    try {
                        await taskStore.fetchTaskDetails(taskId, true) // Force refresh
                        console.log(`✅ Refreshed task details for: ${taskId}`)
                    } catch (error) {
                        console.error(`❌ Failed to refresh task ${taskId}:`, error)
                    }
                }
            }

            // ⭐ Show summary of sync results
            if (successCount > 0) {
                $toast.success({
                    title: "Sync Complete",
                    message: `${successCount} record(s) synced successfully.`,
                    position: "topCenter",
                })
                console.log(`✅ Sync complete: ${successCount} succeeded, ${failedCount} failed`)
            } else if (failedCount > 0) {
                $toast.error({
                    title: "Sync Failed",
                    message: `${failedCount} record(s) failed to sync.`,
                    position: "topCenter",
                })
                console.log(`❌ Sync complete: All ${failedCount} operations failed`)
            }
        },

        async _executeOperation(operation) {
            const { fetchApi } = useApi()

            await fetchApi(operation.endpoint, {
                method: operation.method,
                body: operation.data
            })
        },

        setOfflineStatus(offline) {
            this.isOffline = offline

            if (!offline && this.hasPendingOperations) {
                console.log('🌐 Back online - processing queued operations')
                this.processQueue()
            }
        },

        _saveQueueToStorage() {
            try {
                localStorage.setItem('syncQueue', JSON.stringify(this.queue))
            } catch (error) {
                const $toast = useToast()
                $toast.error({
                    title: "Error",
                    message: "Failed to save.",
                    position: "topCenter"
                })
            }
        },

        loadQueueFromStorage() {
            try {
                const saved = localStorage.getItem('syncQueue')
                if (saved) {
                    this.queue = JSON.parse(saved)
                    console.log(`📦 Loaded ${this.queue.length} queued operation(s) from storage`)
                }
            } catch (error) {
                const $toast = useToast()
            }
        },

        clearQueue() {
            const $toast = useToast()

            this.queue = []
            this._saveQueueToStorage()
            console.log('🗑️ Queue manually cleared')
        }
    }
})