import type { VitePWAOptions } from 'vite-plugin-pwa'

declare module 'nuxt/schema' {
  interface NuxtConfig {
    /** Options for @vite-pwa/nuxt */
    pwa?: VitePWAOptions
  }

  interface NuxtOptions {
    /** Options for @vite-pwa/nuxt */
    pwa?: VitePWAOptions
  }
}

export {} // ✅ ensures this file is treated as a module
