import { defineNuxtConfig } from 'nuxt/config'
import path from 'path'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  app: {
    baseURL: '/',
    buildAssetsDir: '/_nuxt/',
  },

  runtimeConfig: {
    public: {
      // Use proxy path in development, full URL in production
      apiBase: process.env.NODE_ENV === 'production' 
        ? process.env.NUXT_PUBLIC_API_BASE 
        : '/api/v1',
    },
  },
  
  modules: [
    '@pinia/nuxt',
    '@nuxtjs/tailwindcss',
    '@vite-pwa/nuxt',
    'nuxt-toast'
  ],

  toast: {
    settings: {
      rtl: false,
      position: 'bottomCenter',
      timeout: 5000,
      closeOnEscape: true,
      closeOnClick: true,
      pauseOnHover: true,
    }
  },

  alias: {
    '@': path.resolve(__dirname),
    '~': path.resolve(__dirname),
  },

  vite: {
    plugins: [tsconfigPaths()],
  },
 
  nitro: {
    preset: 'netlify',
    // Add development proxy to avoid CORS issues
    devProxy: {
      '/api': {
        target: process.env.NUXT_PUBLIC_API_BASE || 'https://app.agdeck.com.ng/api/v1',
        changeOrigin: true,
        prependPath: false,
      }
    }
  },

  pwa: {
    registerType: 'autoUpdate',

    manifest: {
      name: 'AgDeck',
      short_name: 'AgDeck',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#f9f8fb',
      theme_color: '#845ADF',
      description: 'AgDeck — manage routines, records, and more efficiently',
      icons: [
        { src: '/icons/icon-48x48.png', sizes: '48x48', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-72x72.png', sizes: '72x72', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-96x96.png', sizes: '96x96', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-144x144.png', sizes: '144x144', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-256x256.png', sizes: '256x256', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-384x384.png', sizes: '384x384', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      ],
      screenshots: [
        {
          src: '/screens/desktop-preview.png',
          sizes: '1280x720',
          type: 'image/png',
          form_factor: 'wide'
        },
        {
          src: '/screens/mobile-preview.png',
          sizes: '414x896',
          type: 'image/png',
          form_factor: 'narrow'
        }
      ]
    },

    workbox: {
      cleanupOutdatedCaches: true,
      clientsClaim: true,
      skipWaiting: true,
      globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
      navigateFallback: '/index.html',
    },

    devOptions: {
      enabled: true,
    },
  },
})