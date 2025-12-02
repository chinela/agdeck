<!-- components/EmptyRecord.vue -->
<template>
    <div class="text-center py-12">
        <div class="mx-auto w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
            <span class="material-symbols-outlined text-gray-400 text-3xl">
                description
            </span>
        </div>
        <h3 class="text-lg font-medium text-foreground-light dark:text-foreground-dark mb-2">
            No records found
        </h3>
        <p class="text-muted-light dark:text-muted-dark mb-6 max-w-sm mx-auto">
            {{ emptyMessage }}
        </p>
    </div>
</template>

<script setup>
const props = defineProps({
    filters: {
        type: Object,
        default: () => ({})
    }
})

const emptyMessage = computed(() => {
    if (props.filters.data_type || props.filters.pen_id) {
        return 'No records match your current filters. Try adjusting your filters to see more results.'
    }
    return "You haven't recorded any data yet. Start by completing some tasks to create records."
})
</script>