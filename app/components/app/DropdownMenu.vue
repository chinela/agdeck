<template>
    <div
        class="absolute right-4 top-12 z-20 w-48 rounded-md bg-background-light py-1 shadow-lg ring-1 ring-black ring-opacity-5 dark:bg-background-dark/90 dark:ring-white/10">
        
        <!-- Profile -->
        <NuxtLink 
            to="/dashboard/profile"
            class="block px-4 py-2 text-sm text-content-light hover:bg-primary/10 dark:text-content-dark dark:hover:bg-primary/20"
            @click="closeDropdown"
        >
            Profile
        </NuxtLink>

        <!-- Change Password -->
        <NuxtLink 
            to="/dashboard/change-password"
            class="block px-4 py-2 text-sm text-content-light hover:bg-primary/10 dark:text-content-dark dark:hover:bg-primary/20"
            @click="closeDropdown"
        >
            Change Password
        </NuxtLink>

        <!-- Logout -->
        <button
            @click="handleLogout"
            class="block w-full text-left px-4 py-2 text-sm text-content-light hover:bg-primary/10 dark:text-content-dark dark:hover:bg-primary/20"
        >
            Logout
        </button>
    </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const uiStore = useUiStore()
const auth = useAuthStore()
const $toast = useToast()

const closeDropdown = () => {
    uiStore.isDropdownOpen = false
}

function handleLogout() {
    closeDropdown()
    auth.logout()
    $toast.success({ title: 'Hello', message: 'Logged out successfully!!!' })
}
</script>
