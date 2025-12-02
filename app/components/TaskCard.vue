<template>
    <NuxtLink :to="`/dashboard/tasks/${task.id}/details`" 
              class="task-card bg-white dark:bg-subtle-dark p-4 rounded-lg border border-gray-200 dark:border-gray-800 block
                     transition-transform hover:-translate-y-1 active:scale-[0.98]">
        <div class="flex justify-between items-start">
            <h3 class="font-semibold text-sm line-clamp-2">{{ task.routine_name }}</h3>
            <div class="px-2.5 py-1 text-xs font-medium rounded-full whitespace-nowrap shrink-0 ml-2" 
                 :class="statusClass(task.status)">
                {{ formatStatus(task.status) }}
            </div>
        </div>

        <p class="text-sm text-muted-light dark:text-muted-dark mt-1">
            {{ task.due_date_formatted }}
        </p>

        <div class="flex items-center justify-between mt-2">
            <div class="flex items-center text-sm text-muted-light dark:text-muted-dark">
                <span class="material-symbols-outlined text-base mr-1.5">fence</span>
                <span>Total Pens: {{ task.related_pens_count }}</span>
            </div>

            <p v-if="task.frequency" class="text-xs text-muted-light dark:text-muted-dark whitespace-nowrap">
                {{ formatFrequency(task.frequency) }}
            </p>
        </div>
    </NuxtLink>
</template>

<script>
export default {
    name: "TaskCard",
    props: {
        task: {
            type: Object,
            required: true,
        },
    },
    methods: {
        statusClass(status) {
            if (!status || typeof status !== 'string') {
                return "bg-gray-200 text-gray-700 dark:bg-gray-700/40 dark:text-gray-300";
            }

            const statusLower = status.toLowerCase();
            
            switch (statusLower) {
                case "in progress":
                case "in-progress":
                    return "bg-yellow-500/20 text-yellow-700 dark:bg-yellow-400/20 dark:text-yellow-300";
                case "pending":
                    return "bg-yellow-500/20 text-yellow-700 dark:bg-yellow-400/20 dark:text-yellow-300";
                case "overdue":
                    return "bg-red-500/20 text-red-700 dark:bg-red-400/20 dark:text-red-300";
                case "cancelled":
                    return "bg-red-500/20 text-red-700 dark:bg-red-400/20 dark:text-red-300";
                case "to-do":
                case "to_do":
                    return "bg-blue-500/20 text-blue-700 dark:bg-blue-400/20 dark:text-blue-300";
                case "new":
                    return "bg-blue-500/20 text-blue-700 dark:bg-blue-400/20 dark:text-blue-300";
                case "completed":
                    return "bg-green-500/20 text-green-700 dark:bg-green-400/20 dark:text-green-300";
                default:
                    return "bg-gray-200 text-gray-700 dark:bg-gray-700/40 dark:text-gray-300";
            }
        },

        formatStatus(status) {
            if (!status) return 'Unknown';
            
            const statusMap = {
                'in-progress': 'In Progress',
                'to_do': 'To Do',
                'new': 'New',
                'pending': 'Pending',
                'completed': 'Completed',
                'cancelled': 'Cancelled',
                'overdue': 'Overdue'
            };
            
            return statusMap[status.toLowerCase()] || this.capitalizeFirst(status);
        },

        capitalizeFirst(string) {
            if (!string) return '';
            return string.charAt(0).toUpperCase() + string.slice(1);
        },

        formatFrequency(frequency) {
            if (!frequency) return '';
            
            // Handle different frequency formats from your API
            if (typeof frequency === 'string') {
                // If it's already formatted like "1 None", "8 Day"
                return frequency;
            }
            
            // If you need to format it from intervals data
            return frequency;
        }
    },
};
</script>

<style scoped>
.task-card {
    position: relative;
    overflow: hidden;
    cursor: pointer;
    user-select: none;
}

.task-card .ripple {
    position: absolute;
    border-radius: 50%;
    transform: scale(0);
    animation: ripple-animation 0.6s linear;
    background-color: rgba(132, 90, 223, 0.3);
    pointer-events: none;
}

.line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

@keyframes ripple-animation {
    to {
        transform: scale(4);
        opacity: 0;
    }
}

/* Optional: adjust ripple color slightly for dark mode */
@media (prefers-color-scheme: dark) {
    .task-card .ripple {
        background-color: rgba(132, 90, 223, 0.4);
    }
}
</style>