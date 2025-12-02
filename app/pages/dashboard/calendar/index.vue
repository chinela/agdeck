<template>
    <div class="flex flex-col flex-grow pb-24 bg-gray-50 dark:bg-gray-900">
        <!-- Calendar Section -->
        <div class="p-4">
            <div class="rounded-2xl bg-white dark:bg-gray-800 shadow-md shadow-gray-100 dark:shadow-gray-900/30 p-4">
                <!-- Header -->
                <div class="flex items-center justify-between mb-4">
                    <button class="p-2 hover:bg-green-500/10 transition-colors" aria-label="Previous month"
                        @click="prevMonth" :disabled="loading">
                        <svg class="text-gray-700 dark:text-gray-300" fill="none" height="20" stroke="currentColor"
                            stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24"
                            width="20" xmlns="http://www.w3.org/2000/svg">
                            <polyline points="15 18 9 12 15 6" />
                        </svg>
                    </button>

                    <h2 class="text-lg font-bold text-gray-800 dark:text-gray-100">
                        {{ monthYear }}
                    </h2>

                    <button class="p-2 hover:bg-green-500/10 transition-colors" aria-label="Next month"
                        @click="nextMonth" :disabled="loading">
                        <svg class="text-gray-700 dark:text-gray-300" fill="none" height="20" stroke="currentColor"
                            stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24"
                            width="20" xmlns="http://www.w3.org/2000/svg">
                            <polyline points="9 18 15 12 9 6" />
                        </svg>
                    </button>
                </div>

                <!-- Day headers -->
                <div class="flex text-center mb-2">
                    <div v-for="d in daysOfWeek" :key="d"
                        class="flex-1 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
                        {{ d }}
                    </div>
                </div>

                <!-- Calendar grid -->
                <div class="flex flex-col gap-1">
                    <div v-for="(week, i) in weeks" :key="'week-' + i" class="flex gap-1">
                        <div v-for="(day, j) in week" :key="'day-' + i + '-' + j"
                            class="flex-1 flex justify-center relative">
                            <template v-if="day">
                                <button 
                                    @click="selectDate(day)" 
                                    :class="[
                                        'flex items-center justify-center w-10 h-10 text-sm transition-all duration-200 focus:outline-none',
                                        isSelected(day)
                                            ? 'bg-primary text-white font-semibold shadow'
                                            : isToday(day)
                                                ? 'border-2 border-green-500 text-green-700 dark:text-green-400'
                                                : 'hover:bg-green-500/10 text-gray-700 dark:text-gray-300'
                                    ]"
                                    :disabled="loading"
                                >
                                    {{ day.getDate() }}
                                </button>

                                <!-- Task indicators - Show both if needed -->
                                <div class="absolute bottom-1 flex gap-0.5">
                                    <!-- Red indicator for due tasks -->
                                    <div v-if="hasDueTasks(day)"
                                        class="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                                    <!-- Orange indicator for all other tasks -->
                                    <div v-if="hasOtherTasks(day)"
                                        class="w-1.5 h-1.5 rounded-full bg-orange-300"></div>
                                </div>
                            </template>
                            <template v-else>
                                <div class="w-10 h-10"></div>
                            </template>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Tasks Section -->
        <div class="px-4 space-y-3">
            <h3 class="text-lg font-bold px-2 mt-4 text-gray-800 dark:text-gray-100">
                Tasks for {{ selectedDateText }}
            </h3>

            <!-- Loading State for Tasks -->
            <div v-if="loading" class="flex justify-center items-center py-8">
                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span class="ml-2 text-muted-light dark:text-muted-dark">Loading tasks...</span>
            </div>

            <!-- Error State -->
            <div v-else-if="error" class="text-center py-8">
                <p class="text-red-500 mb-2">Failed to load tasks</p>
                <button @click="loadCalendarData" class="px-4 py-2 bg-primary text-white rounded text-sm">
                    Try Again
                </button>
            </div>

            <!-- Tasks Content -->
            <div v-else>
                <div v-if="filteredTasks.length > 0" class="space-y-3">
                    <TaskCard v-for="task in filteredTasks" :key="task.id" :task="task" />
                </div>
                <EmptyTask v-else :small="false" />
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useUiStore } from "~/stores/ui";

definePageMeta({ middleware: ['auth'] })

const uiStore = useUiStore();
uiStore.setActiveMenu("calendar");
uiStore.setTitle("Calendar");
uiStore.setShowBack(false);

const { fetchApi } = useApi();

// normalize "today" to local date (midnight) to avoid timezone shifts
const rawNow = new Date();
const today = new Date(rawNow.getFullYear(), rawNow.getMonth(), rawNow.getDate());

const currentMonth = ref(today.getMonth());
const currentYear = ref(today.getFullYear());
const selectedDate = ref(new Date(today)); // normalized
const loading = ref(false);
const error = ref(null);

// API data
const tasks = ref([]);
const monthTasks = ref([]);
const dueTasks = ref([]); // Add this for due tasks

const daysOfWeek = ["S", "M", "T", "W", "T", "F", "S"];

// helper to format a Date using local fields (YYYY-MM-DD) — avoids UTC issues
function formatDateLocal(d) {
    if (!(d instanceof Date)) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

// Load calendar data from API
const loadCalendarData = async (date = null) => {
    loading.value = true;
    error.value = null;

    try {
        // Use provided date or current selected date
        const queryDate = date || formatDateLocal(selectedDate.value);

        const response = await fetchApi(`/calendar?date=${queryDate}`);

        tasks.value = response.data.tasks || [];
        monthTasks.value = response.data.monthTask || [];
        dueTasks.value = response.data.dueTasks || []; // Load due tasks

    } catch (err) {
        error.value = err.message || 'Failed to load calendar data';
        console.error('Error loading calendar data:', err);
    } finally {
        loading.value = false;
    }
};

// month + year label
const monthYear = computed(() =>
    new Date(currentYear.value, currentMonth.value).toLocaleString("default", {
        month: "long",
        year: "numeric",
    })
);

// calendar weeks generator
const weeks = computed(() => {
    const firstDay = new Date(currentYear.value, currentMonth.value, 1);
    const lastDay = new Date(currentYear.value, currentMonth.value + 1, 0);
    const days = [];
    let week = new Array(firstDay.getDay()).fill(null);

    for (let i = 1; i <= lastDay.getDate(); i++) {
        week.push(new Date(currentYear.value, currentMonth.value, i));
        if (week.length === 7) {
            days.push(week);
            week = [];
        }
    }
    if (week.length > 0) {
        while (week.length < 7) week.push(null);
        days.push(week);
    }
    return days;
});

// helpers using local date formatting (avoid toISOString)
const isToday = (date) => {
    if (!(date instanceof Date)) return false;
    return formatDateLocal(date) === formatDateLocal(today);
};

const isSelected = (date) => {
    if (!(date instanceof Date)) return false;
    return formatDateLocal(date) === formatDateLocal(selectedDate.value);
};

const selectDate = async (date) => {
    if (!(date instanceof Date) || loading.value) return;

    // normalize selectedDate to local midnight
    selectedDate.value = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    // Load tasks for selected date
    await loadCalendarData();
};

const selectedDateText = computed(() =>
    selectedDate.value.toLocaleDateString("default", {
        month: "long",
        day: "numeric",
        year: "numeric",
    })
);

// Check if a date has any tasks (orange indicator)
const hasTasks = (date) => {
    if (!(date instanceof Date)) return false;
    const dateStr = formatDateLocal(date);

    const monthTask = monthTasks.value.find(task => {
        const taskDate = new Date(task.due_date);
        return formatDateLocal(taskDate) === dateStr;
    });

    return monthTask ? monthTask.total_tasks > 0 : false;
};

// Check if a date has due tasks (red indicator)
const hasDueTasks = (date) => {
    if (!(date instanceof Date)) return false;
    const dateStr = formatDateLocal(date);

    const dueTask = dueTasks.value.find(task => {
        const taskDate = new Date(task.due_date);
        return formatDateLocal(taskDate) === dateStr;
    });

    return dueTask ? dueTask.total_tasks > 0 : false;
};

// Check if a date has other tasks (non-due tasks - completed/cancelled)
const hasOtherTasks = (date) => {
    if (!(date instanceof Date)) return false;
    const dateStr = formatDateLocal(date);
    
    // Get total tasks count
    const monthTask = monthTasks.value.find(task => {
        const taskDate = new Date(task.due_date);
        return formatDateLocal(taskDate) === dateStr;
    });
    
    // Get due tasks count
    const dueTask = dueTasks.value.find(task => {
        const taskDate = new Date(task.due_date);
        return formatDateLocal(taskDate) === dateStr;
    });
    
    const totalTasks = monthTask ? monthTask.total_tasks : 0;
    const dueTasksCount = dueTask ? dueTask.total_tasks : 0;
    
    // Return true if there are tasks that are NOT due tasks
    return totalTasks > dueTasksCount;
};

// Get filtered tasks for selected date
const filteredTasks = computed(() => {
    if (!selectedDate.value) return [];

    const dateStr = formatDateLocal(selectedDate.value);
    return tasks.value.filter(task => {
        const taskDate = new Date(task.due_date);
        return formatDateLocal(taskDate) === dateStr;
    });
});

// navigation
const prevMonth = async () => {
    if (loading.value) return;

    if (currentMonth.value === 0) {
        currentMonth.value = 11;
        currentYear.value--;
    } else {
        currentMonth.value--;
    }

    // Load data for the first day of the new month
    const firstDayOfMonth = new Date(currentYear.value, currentMonth.value, 1);
    await loadCalendarData(formatDateLocal(firstDayOfMonth));

    // Update selected date to first day of month
    selectedDate.value = firstDayOfMonth;
};

const nextMonth = async () => {
    if (loading.value) return;

    if (currentMonth.value === 11) {
        currentMonth.value = 0;
        currentYear.value++;
    } else {
        currentMonth.value++;
    }

    // Load data for the first day of the new month
    const firstDayOfMonth = new Date(currentYear.value, currentMonth.value, 1);
    await loadCalendarData(formatDateLocal(firstDayOfMonth));

    // Update selected date to first day of month
    selectedDate.value = firstDayOfMonth;
};

// Watch for month/year changes to update URL
watch([currentMonth, currentYear], () => {
    const firstDayOfMonth = new Date(currentYear.value, currentMonth.value, 1);
    const queryDate = formatDateLocal(firstDayOfMonth);

    // Update URL without triggering navigation
    const url = new URL(window.location);
    url.searchParams.set('date', queryDate);
    window.history.replaceState({}, '', url);
});

// Load initial data
onMounted(() => {
    // Check if there's a date in URL query params
    const urlParams = new URLSearchParams(window.location.search);
    const urlDate = urlParams.get('date');

    if (urlDate) {
        const [year, month, day] = urlDate.split('-').map(Number);
        selectedDate.value = new Date(year, month - 1, day);
        currentMonth.value = month - 1;
        currentYear.value = year;
    }

    loadCalendarData();
});
</script>

<style scoped>
/* Slight pulse for today indicator */
button.border-2.border-green-500 {
    animation: pulseToday 2s infinite ease-in-out;
    background-color: rgba(16, 185, 129, 0.15);
    border: 2px solid #10b981;
    color: #065f46;
    font-weight: 600;
}

@keyframes pulseToday {

    0%,
    100% {
        box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4);
    }

    50% {
        box-shadow: 0 0 0 6px rgba(16, 185, 129, 0);
    }
}

/* Loading state */
button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
</style>