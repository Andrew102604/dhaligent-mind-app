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
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      injectManifest: {
        // Story videos are downloaded into their own cache by src/sw.js.
        // Do not precache them a second time (avoids duplicating ~70 MB).
        globPatterns: ['**/*.{js,css,html,png,jpg,jpeg,svg,ico,woff2,webp}'],
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024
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
