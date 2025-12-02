<template>
    <input :id="id" :type="type" :placeholder="placeholder" :required="required" :value="modelValue"
        @input="$emit('update:modelValue', $event.target.value)"
        class="form-input block w-full rounded-lg border-0 bg-background-light dark:bg-background-dark py-3 px-4 text-content-light dark:text-content-dark placeholder:text-subtle-light dark:placeholder:text-subtle-dark ring-1 ring-inset ring-border-light dark:ring-border-dark focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6" />
</template>

<script setup>
defineProps({
    id: { type: String, required: true },
    type: { type: String, default: 'text' },
    placeholder: { type: String, default: '' },
    modelValue: { type: String, default: '' },
    required: { type: Boolean, default: false },
})

defineEmits(['update:modelValue'])
</script>
