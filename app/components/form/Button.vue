<template>
    <button :type="type" :disabled="disabled || loading" @click="$emit('click', $event)" class="w-full font-bold py-4 rounded-xl shadow-lg text-white
           bg-primary shadow-primary/30 disabled:opacity-50 disabled:cursor-not-allowed
           flex justify-center items-center gap-2">
        <!-- Tiny spinner when loading -->
        <svg v-if="loading" class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none"
            viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
        </svg>

        <span v-if="!loading">
            <slot />
        </span>
    </button>
</template>

<script setup>
defineProps({
    type: { type: String, default: 'button' },
    loading: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
})

defineEmits(['click'])
</script>
