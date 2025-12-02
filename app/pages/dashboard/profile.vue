<template>
    <main class="flex-1 overflow-y-auto p-4">
        <div class="flex flex-col items-center space-y-4">
            <div
                class="h-32 w-32 rounded-full flex items-center justify-center text-4xl font-semibold bg-primary/10 text-primary">
                {{ auth.user?.full_name?.slice(0, 2).toUpperCase() }}
            </div>

            <div class="text-center">
                <p class="text-2xl font-bold text-foreground-light dark:text-foreground-dark">
                    {{ auth.user?.full_name }}
                </p>

                <p class="text-foreground-secondary-light dark:text-foreground-secondary-dark">
                    {{ auth.user?.position }}
                </p>

                <p class="text-sm text-foreground-secondary-light dark:text-foreground-secondary-dark">
                    Joined {{ new Date(auth.user?.created_at).getFullYear() }}
                </p>
            </div>
        </div>

        <div class="mt-8">
            <h2 class="px-4 text-sm font-medium text-foreground-secondary-light dark:text-foreground-secondary-dark">
                ACCOUNT</h2>
            <div
                class="mt-2 flex flex-col divide-y divide-surface-light dark:divide-surface-dark/50 rounded-lg bg-white dark:bg-gray-800">
                <div class="flex items-center gap-4 p-4">
                    <div
                        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <svg fill="currentColor" height="24px" viewBox="0 0 256 256" width="24px"
                            xmlns="http://www.w3.org/2000/svg">
                            <path
                                d="M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48Zm-96,85.15L52.57,64H203.43ZM98.71,128,40,181.81V74.19Zm11.84,10.85,12,11.05a8,8,0,0,0,10.82,0l12-11.05,58,53.15H52.57ZM157.29,128,216,74.18V181.82Z">
                            </path>
                        </svg>
                    </div>
                    <div>
                        <p
                            class="text-sm font-medium text-foreground-secondary-light dark:text-foreground-secondary-dark">
                            Email</p>
                        <p class="font-medium text-foreground-light dark:text-foreground-dark">
                            {{ auth.user?.email }}
                        </p>
                    </div>
                </div>
                <div class="flex items-center gap-4 p-4">
                    <div
                        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <svg fill="currentColor" height="24px" viewBox="0 0 256 256" width="24px"
                            xmlns="http://www.w3.org/2000/svg">
                            <path
                                d="M222.37,158.46l-47.11-21.11-.13-.06a16,16,0,0,0-15.17,1.4,8.12,8.12,0,0,0-.75.56L134.87,160c-15.42-7.49-31.34-23.29-38.83-38.51l20.78-24.71c.2-.25.39-.5.57-.77a16,16,0,0,0,1.32-15.06l0-.12L97.54,33.64a16,16,0,0,0-16.62-9.52A56.26,56.26,0,0,0,32,80c0,79.4,64.6,144,144,144a56.26,56.26,0,0,0,55.88-48.92A16,16,0,0,0,222.37,158.46ZM176,208A128.14,128.14,0,0,1,48,80,40.2,40.2,0,0,1,82.87,40a.61.61,0,0,0,0,.12l21,47L83.2,111.86a6.13,6.13,0,0,0-.57.77,16,16,0,0,0-1,15.7c9.06,18.53,27.73,37.06,46.46,46.11a16,16,0,0,0,15.75-1.14,8.44,8.44,0,0,0,.74-.56L168.89,152l47,21.05h0s.08,0,.11,0A40.21,40.21,0,0,1,176,208Z">
                            </path>
                        </svg>
                    </div>
                    <div>
                        <p
                            class="text-sm font-medium text-foreground-secondary-light dark:text-foreground-secondary-dark">
                            Phone</p>
                        <p class="font-medium text-foreground-light dark:text-foreground-dark">
                            {{ auth.user?.phone }}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    </main>
</template>

<script setup>
import { useUiStore } from '~/stores/ui';
import { useAuthStore } from '~/stores/auth'
const uiStore = useUiStore();
uiStore.setTitle('Profile');
uiStore.setActiveMenu('profile');
uiStore.setShowBack(false);

definePageMeta({ middleware: ['auth'] })

const auth = useAuthStore()
auth.initializeAuth()
</script>

<style lang="scss" scoped></style>