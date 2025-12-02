<template>
    <div class="flex flex-col min-h-screen">
        <AppHeader />
        <main class="flex-1 overflow-y-auto pb-28 bg-[#F7F7F7] dark:bg-[#1C1C1E]">
            <slot />
        </main>
        <AppBottomMenu>
            <slot name="menu" />
        </AppBottomMenu>
    </div>
</template>

<script setup>

</script>
