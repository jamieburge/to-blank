import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Relative paths, so the site works at any GitHub Pages address.
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'To-Blank',
        short_name: 'To-Blank',
        description: 'Lists of things to watch, read, play, eat, or anything else.',
        // Hides Android's navigation and status bars until you swipe. Where it isn't supported, it acts as standalone.
        display: 'fullscreen',
        start_url: '.',
        scope: '.',
        background_color: '#eceef3',
        theme_color: '#eceef3',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/(static\.tvmaze\.com|image\.tmdb\.org|covers\.openlibrary\.org)\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'covers',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 60 },
            },
          },
        ],
      },
    }),
  ],
})
