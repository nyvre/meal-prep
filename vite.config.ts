import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/meal-prep/' : '/',
  plugins: [react(), VitePWA({ registerType: 'autoUpdate', includeAssets: ['favicon.ico', 'apple-touch-icon.png'], manifest: { name: 'Meal Prep', short_name: 'Meal Prep', lang: 'en', start_url: './', display: 'standalone', background_color: '#101210', theme_color: '#101210', icons: [{ src: 'pwa-icon.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: 'pwa-icon.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,ico}'] } })],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@firebase/auth/')) return 'firebase-auth';
          if (id.includes('/node_modules/@firebase/firestore/')) return 'firebase-firestore';
          if (id.includes('/node_modules/@firebase/')) return 'firebase-shared';
          if (id.includes('/node_modules/firebase/')) return 'firebase-sdk';
        },
      },
    },
  },
});
