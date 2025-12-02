<!-- components/RecordCard.vue -->
<template>
    <NuxtLink :to="`/dashboard/records/${record.id}/details`" class="bg-white block dark:bg-card-dark rounded-lg border border-border-light dark:border-border-dark p-4">
        <div class="flex justify-between items-start mb-3">
            <div class="flex-1">
                <h3 class="font-semibold text-foreground-light dark:text-foreground-dark text-sm mb-1">
                    {{ record.indicator?.description || 'N/A' }}
                </h3>
                <p class="text-xs text-muted-light dark:text-muted-dark mb-2">
                    <span class="material-symbols-outlined text-xs">location_on</span>
                        {{ record.pen?.name || 'N/A' }}
                </p>
                <div class="flex items-center gap-4 text-xs text-muted-light dark:text-muted-dark">
                    <span class="flex items-center gap-1">
                        <span class="material-symbols-outlined text-xs">schedule</span>
                        {{ formatDate(record.created_at) }}
                    </span>
                </div>
            </div>
            <span class="material-symbols-outlined text-subtle-light dark:text-subtle-dark">
                chevron_right
            </span>
        </div>
    </NuxtLink>
</template>

<script setup>
const props = defineProps({
    record: {
        type: Object,
        required: true
    }
})

const dataTypeClass = computed(() => {
    const dataType = props.record.indicator?.data_type?.toLowerCase()
    const classes = {
        text: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
        number: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
        'yes/no': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
        date: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300'
    }
    return classes[dataType] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
})

const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    })
}
</script>