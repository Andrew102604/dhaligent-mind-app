import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  server: {
    proxy: { '/api': 'http://localhost:3000' }
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        navigateFallbackDenylist: [/^\/api/],
        // Include the lesson MP4 files in the install-time precache.
        // The 10 videos are about 70 MB total; each file is below 20 MB.
        // This makes every Story video available after the first successful
        // app installation/update, even when the device is offline.
        globPatterns: [
          '**/*.{js,css,html,png,jpg,jpeg,svg,ico,woff2,webp,mp4}'
        ],
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /\/discussion\/slides\/.*\.webp$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'dm-discussion-slides',
              expiration: { maxEntries: 120, maxAgeSeconds: 2592000 },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'dm-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 31536000 },
              cacheableResponse: { statuses: [0, 200] }
            }
          }
        ]
      },
      manifest: {
        name: 'DhaLiGent Mind 2026',
        short_name: 'DhaLiGent',
        description: 'Think, Understand, Achieve. This app helps your mind learn and grow.',
        categories: ['education'],
        orientation: 'any',
        theme_color: '#0d2b55',
        background_color: '#f8fafc',
        display: 'standalone',
        display_override: ['fullscreen', 'standalone'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      }
    })
  ]
});
