<!-- components/InstallPrompt.vue -->
<template>
  <!-- Install Button (only on login page) -->
  <button 
    v-if="showInstallButton && isLoginPage" 
    @click="handleInstall"
    class="fixed bottom-6 right-6 bg-[#845ADF] text-white px-6 py-3 rounded-xl shadow-2xl z-50 font-semibold flex items-center gap-2 hover:bg-[#6d48b8] transition-all">
    <span>📱</span>
    <span>Install App</span>
  </button>

  <!-- Popup (shows every 60 mins on other pages) -->
  <div 
    v-if="showPopup && !isLoginPage" 
    class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
    @click.self="dismissPopup">
    <div class="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
      <div class="text-center">
        <div class="text-5xl mb-4">📱</div>
        <h3 class="text-xl font-bold mb-2 text-gray-900 dark:text-white">
          Install AgDeck
        </h3>
        <p class="text-gray-600 dark:text-gray-300 mb-6">
          Get quick access and work offline by installing our app!
        </p>
        
        <div class="flex gap-3">
          <button 
            @click="handleInstall"
            class="flex-1 bg-[#845ADF] text-white px-4 py-3 rounded-lg font-semibold hover:bg-[#6d48b8] transition-colors">
            Install Now
          </button>
          <button 
            @click="dismissPopup"
            class="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-4 py-3 rounded-lg font-semibold hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">
            Maybe Later
          </button>
        </div>
        
        <button 
          @click="neverShowAgain"
          class="mt-3 text-sm text-gray-500 dark:text-gray-400 hover:underline">
          Don't show again
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const showInstallButton = ref(false)
const showPopup = ref(false)
const isIOS = ref(false)
let installPrompt = null
let popupInterval = null

const isLoginPage = computed(() => {
  const loginPaths = ['/login', '/', '/auth/login', '/signin']
  return loginPaths.includes(route.path)
})

const isAppInstalled = () => {
  const standalone = window.matchMedia('(display-mode: standalone)').matches
  const installed = localStorage.getItem('pwa_installed') === 'true'
  return standalone || installed
}

const isPermanentlyDismissed = () => {
  return localStorage.getItem('pwa_never_show') === 'true'
}

const getLastPopupTime = () => {
  const lastTime = localStorage.getItem('pwa_last_popup')
  return lastTime ? parseInt(lastTime) : 0
}

const setLastPopupTime = () => {
  localStorage.setItem('pwa_last_popup', Date.now().toString())
}

const shouldShowPopup = () => {
  if (isAppInstalled() || isPermanentlyDismissed() || isLoginPage.value) {
    return false
  }
  
  const lastPopupTime = getLastPopupTime()
  const sixtyMinutes = 60 * 60 * 1000
  const timeSinceLastPopup = Date.now() - lastPopupTime
  
  return timeSinceLastPopup >= sixtyMinutes
}

const dismissPopup = () => {
  showPopup.value = false
  setLastPopupTime()
}

const neverShowAgain = () => {
  localStorage.setItem('pwa_never_show', 'true')
  showPopup.value = false
}

onMounted(() => {
  if (isAppInstalled() || isPermanentlyDismissed()) {
    return
  }

  // Detect iOS
  isIOS.value = /iPad|iPhone|iPod/.test(navigator.userAgent)

  // Listen for install prompt (Android/Desktop/Windows)
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    installPrompt = e
    showInstallButton.value = true
  })

  // Only show button immediately for iOS (since they don't have beforeinstallprompt)
  if (isIOS.value) {
    showInstallButton.value = true
  }

  window.addEventListener('appinstalled', () => {
    localStorage.setItem('pwa_installed', 'true')
    showInstallButton.value = false
    showPopup.value = false
    
    if (popupInterval) {
      clearInterval(popupInterval)
    }
  })

  if (shouldShowPopup()) {
    setTimeout(() => {
      showPopup.value = true
      setLastPopupTime()
    }, 5000)
  }

  popupInterval = setInterval(() => {
    if (shouldShowPopup()) {
      showPopup.value = true
      setLastPopupTime()
    }
  }, 60000)
})

onUnmounted(() => {
  if (popupInterval) {
    clearInterval(popupInterval)
  }
})

const handleInstall = async () => {
  // Check if we have the install prompt (Android/Desktop/Windows)
  if (installPrompt) {
    try {
      installPrompt.prompt()
      const result = await installPrompt.userChoice

      if (result.outcome === 'accepted') {
        localStorage.setItem('pwa_installed', 'true')
        showInstallButton.value = false
        showPopup.value = false
      } else {
        dismissPopup()
      }

      installPrompt = null
    } catch (err) {
      console.error('Install error:', err)
      dismissPopup()
    }
    return
  }

  // Fallback: Show instructions based on platform
  if (isIOS.value) {
    alert('To install on iOS:\n\n1. Tap the Share button (📤)\n2. Scroll down and tap "Add to Home Screen"\n3. Tap "Add"')
  } else {
    alert('To install:\n\n• Desktop: Look for the install icon in your browser\'s address bar\n• Android: Tap menu (⋮) then "Install app" or "Add to Home Screen"')
  }
  
  dismissPopup()
}
</script>