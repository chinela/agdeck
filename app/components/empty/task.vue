<template>
    <div :class="[
        'w-full mx-auto text-center flex flex-col items-center justify-center',
        small ? 'mt-6 max-w-[180px]' : 'mt-12 max-w-xs'
    ]">
        <!-- Decorative SVG -->
        <svg :viewBox="small ? '0 0 100 100' : '0 0 200 200'" xmlns="http://www.w3.org/2000/svg" class="mx-auto"
            :class="small ? 'w-24 h-24' : ''">
            <path
                d="M37.5,-51.7C51.5,-45.3,67.6,-36.5,75,-23C82.5,-9.5,81.4,8.8,75.4,24.3C69.4,39.9,58.7,52.8,45.2,61.4C31.8,70,15.9,74.4,-1.8,76.5C-19.4,78.6,-38.9,78.4,-51.9,69.5C-64.9,60.6,-71.5,43,-75.3,25.9C-79.1,8.7,-80,-8,-73.5,-21.7C-67.1,-35.3,-53.4,-46,-39.7,-52.6C-26,-59.2,-13,-61.6,-0.1,-61.5C12.9,-61.3,25.7,-58.1,37.5,-51.7Z"
                fill="#845ADF" opacity="0.1" :transform="small ? 'translate(50 50)' : 'translate(100 100)'" />
            <foreignObject :width="small ? 60 : 120" :height="small ? 60 : 120" :x="small ? 20 : 40"
                :y="small ? 20 : 40">
                <div class="flex items-center justify-center h-full">
                    <span class="material-symbols-outlined text-primary" :class="small ? 'text-4xl' : 'text-7xl'">
                        task_alt
                    </span>
                </div>
            </foreignObject>
        </svg>

        <div :class="small ? 'mt-3' : 'mt-6'">
            <h2 :class="[
                'font-semibold text-background-dark dark:text-background-light',
                small ? 'text-base' : 'text-xl'
            ]">
                {{ title }}
            </h2>
            <p v-if="subtitle" :class="[
                'text-subtle-light dark:text-subtle-dark',
                small ? 'text-xs mt-1' : 'text-sm mt-2'
            ]">
                {{ subtitle }}
            </p>
        </div>
    </div>
</template>

<script setup>
defineProps({
    small: {
        type: Boolean,
        default: false,
    },
    title: {
        type: String,
        default: "No tasks yet",
    },
    subtitle: {
        type: String,
        default: "",
    },
});
</script>

<style scoped></style>
