<template>
    <div class="flex flex-col justify-center min-h-screen px-6 py-12">
        <div class="mx-auto w-full max-w-sm">
            <!-- Logo & Titles -->
            <div class="text-center">
                <svg class="h-12 w-auto mx-auto text-primary" fill="none" viewBox="0 0 48 48"
                    xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 40V24M24 40V8M36 40V32" stroke="currentColor" stroke-width="4" stroke-linecap="round"
                        stroke-linejoin="round" />
                    <path d="M6 40H42" stroke="currentColor" stroke-width="4" stroke-linecap="round"
                        stroke-linejoin="round" />
                </svg>
                <h1 class="mt-6 text-3xl font-bold tracking-tight">AgDeck</h1>
                <h2 class="mt-2 text-xl text-subtle-light dark:text-subtle-dark">Welcome back</h2>
            </div>

            <!-- Form -->
            <form @submit.prevent="onSubmit" class="mt-10 space-y-6">
                <div>
                    <label for="username" class="block text-sm font-medium">Username</label>
                    <div class="mt-2">
                        <FormInput id="username" type="text" v-model="username" placeholder="username" required />
                        <p v-if="errors.username" class="text-red-500 text-sm mt-1">
                            {{ errors.username[0] }}
                        </p>
                    </div>
                </div>

                <div>
                    <label for="password" class="block text-sm font-medium">Password</label>
                    <div class="mt-2">
                        <FormInput id="password" type="password" v-model="password" placeholder="••••••••" required />
                        <p v-if="errors.password" class="text-red-500 text-sm mt-1">
                            {{ errors.password[0] }}
                        </p>
                    </div>
                </div>

                <!-- <div class="text-sm text-right">
                    <NuxtLink to="/forgot-password" class="font-semibold text-primary hover:text-primary/80">
                        Forgot password?
                    </NuxtLink>
                </div> -->

                <div>
                    <FormButton type="submit" :loading="isLoading">Login</FormButton>
                </div>
            </form>
        </div>
    </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const $toast = useToast()

definePageMeta({
    layout: 'auth',
    middleware: ['guest']
})

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const username = ref('')
const password = ref('')
const isLoading = computed(() => auth.loading)
const errors = computed(() => auth.errors)

async function onSubmit() {
    const success = await auth.login(username.value, password.value)

    if (success) {
        $toast.success({ message: 'Login successful! Redirecting...' })
        const redirect = route.query.redirect || '/dashboard'
        router.push(redirect)
    } else {
        $toast.error({ message: 'Invalid credentials, please try again.'})
    }
}
</script>
