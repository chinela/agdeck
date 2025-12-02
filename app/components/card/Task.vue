<template>
    <div class="bg-white dark:bg-subtle-dark p-4 rounded-lg shadow-sm">
        <div class="flex justify-between items-start">
            <h3 class="font-bold text-lg">{{ task.title }}</h3>
            <div class="px-2.5 py-1 text-xs font-medium rounded-full" :class="statusClass(task.status)">
                {{ task.status }}
            </div>
        </div>
        <p class="text-sm text-muted-light dark:text-muted-dark mt-1">
            {{ task.dueText }}
        </p>
        <div class="flex items-center justify-between mt-3">
            <div class="flex items-center text-sm text-muted-light dark:text-muted-dark">
                <span class="material-symbols-outlined text-base mr-1.5">fence</span>
                <span>Pens: {{ task.pens }}</span>
            </div>
            <p v-if="task.frequency" class="text-xs text-muted-light dark:text-muted-dark">
                {{ task.frequency }}
            </p>
        </div>
    </div>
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
            switch (status.toLowerCase()) {
                case "in progress":
                    return "bg-yellow-500/20 text-yellow-700 dark:bg-yellow-400/20 dark:text-yellow-300 whitespace-nowrap";
                case "overdue":
                    return "bg-red-500/20 text-red-700 dark:bg-red-400/20 dark:text-red-300 whitespace-nowrap";
                case "to-do":
                    return "bg-blue-500/20 text-blue-700 dark:bg-blue-400/20 dark:text-blue-300 whitespace-nowrap";
                case "completed":
                    return "bg-green-500/20 text-green-700 dark:bg-green-400/20 dark:text-green-300 whitespace-nowrap";
                default:
                    return "";
            }
        },
    },
};
</script>
