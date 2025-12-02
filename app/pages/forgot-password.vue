<template>
    <div class="flex flex-col h-screen justify-between p-6">
        <!-- Header -->
        <header class="flex items-center justify-between">
            <NuxtLink to="/login" class="text-foreground-light dark:text-foreground-dark">
                <span class="material-symbols-outlined text-3xl">arrow_back_ios_new</span>
            </NuxtLink>
            <div class="flex-1"></div>
        </header>

        <!-- Main -->
        <main class="flex flex-col gap-8">
            <div class="text-center">
                <h1 class="text-3xl font-bold text-foreground-light dark:text-foreground-dark">Reset Password</h1>
                <p class="text-base text-placeholder-light dark:text-placeholder-dark mt-2">
                    Enter the email associated with your account and we'll send an email with instructions to reset your
                    password.
                </p>
            </div>

            <div class="flex flex-col gap-4">
                <label for="email" class="text-sm font-medium text-foreground-light dark:text-foreground-dark sr-only">
                    Email
                </label>
                <input id="email" v-model="email" type="email" placeholder="Enter your email"
                    class="form-input block w-full rounded-lg border-0 bg-background-light dark:bg-background-dark py-3 px-4 text-content-light dark:text-content-dark placeholder:text-subtle-light dark:placeholder:text-subtle-dark ring-1 ring-inset ring-border-light dark:ring-border-dark focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6" />
            </div>
            
            <!-- Footer -->
            <footer class="flex flex-col gap-4">
                <button @click="sendResetLink"
                    class="w-full bg-primary text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/30">
                    Send Reset Link
                </button>
            </footer>
        </main>

        <div></div>
    </div>
</template>

<script setup>
definePageMeta({
    layout: 'auth'
})

const email = ref('')

function sendResetLink() {
    console.log('Reset link sent to:', email.value)
    // later connect to your API
}
</script>
