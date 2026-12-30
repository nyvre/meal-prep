import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({ base: process.env.GITHUB_ACTIONS ? '/meal-prep/' : '/', plugins: [react(), VitePWA({ registerType: 'autoUpdate', includeAssets: ['favicon.ico'], manifest: { name: 'Meal Prep', short_name: 'Meal Prep', lang: 'en', start_url: './', display: 'standalone', background_color: '#101210', theme_color: '#101210', icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }] }, workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2,ico}'] } })] });
