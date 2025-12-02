<template>
    <div>
        <main class="flex-grow p-4">
            <div class="space-y-6">
                <div>
                    <label class="mb-2 block text-sm font-medium text-content-light dark:text-content-dark" for="current-password">
                        Current Password
                    </label>
                    <FormInput
                        id="current-password"
                        type="password"
                        placeholder="Enter your current password"
                        v-model="currentPassword"
                        required
                    />
                </div>

                <div>
                    <label class="mb-2 block text-sm font-medium text-content-light dark:text-content-dark" for="new-password">
                        New Password
                    </label>
                    <FormInput
                        id="new-password"
                        type="password"
                        placeholder="Enter your new password"
                        v-model="newPassword"
                        required
                    />
                </div>

                <div>
                    <label class="mb-2 block text-sm font-medium text-content-light dark:text-content-dark" for="confirm-new-password">
                        Confirm New Password
                    </label>
                    <FormInput
                        id="confirm-new-password"
                        type="password"
                        placeholder="Confirm your new password"
                        v-model="confirmPassword"
                        required
                    />
                </div>
            </div>
        </main>

        <footer class="p-4">
            <FormButton
                type="submit"
                :loading="isLoading"
                class="w-full"
                @click="handleChangePassword"
            >
                Change Password
            </FormButton>
        </footer>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { useUiStore } from '~/stores/ui'

const uiStore = useUiStore()
uiStore.setTitle('Change Password')
uiStore.setActiveMenu('password')
uiStore.setShowBack(false)

definePageMeta({ middleware: ['auth'] })

const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const isLoading = ref(false)

const handleChangePassword = () => {
    if (newPassword.value !== confirmPassword.value) {
        alert('Passwords do not match!')
        return
    }

    isLoading.value = true
    setTimeout(() => {
        isLoading.value = false
        alert('Password changed successfully!')
        currentPassword.value = ''
        newPassword.value = ''
        confirmPassword.value = ''
    }, 2000)
    // You can replace this with your actual API call later
    console.log('Changing password:', {
        currentPassword: currentPassword.value,
        newPassword: newPassword.value,
    })
}
</script>

<style lang="scss" scoped></style>
