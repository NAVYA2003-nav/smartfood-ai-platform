import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),

    // ── PWA ─────────────────────────────────────────────────────────────────
    VitePWA({
      // injectManifest: use our own src/sw.js (preserves push-notification
      // logic); Workbox injects the precache asset list at build time.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',

      // SW is registered manually in main.jsx; don't generate a second one.
      registerType: 'prompt',
      injectRegister: false,

      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
        injectionPoint: 'self.__WB_MANIFEST',
      },

      // Enable in dev so you can test install on http://localhost:5173.
      // type:'classic' → plugin bundles the SW with Rollup in dev mode,
      // producing a classic script that can be registered without {type:'module'}.
      devOptions: {
        enabled: true,
        type: 'classic',
      },

      manifest: {
        name: 'SmartFood AI',
        short_name: 'SmartFood',
        description: 'Intelligent Food Redistribution & Hunger Prediction Platform. Reduce food waste, feed lives.',
        start_url: '/',
        scope: '/',
        id: 'com.smartfoodai.app',

        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone'],
        orientation: 'portrait-primary',

        theme_color: '#863bff',
        background_color: '#0f0a1e',

        lang: 'en',
        dir: 'ltr',
        categories: ['food', 'social', 'utilities'],

        icons: [
          { src: '/icons/icon-72.png',      sizes: '72x72',   type: 'image/png' },
          { src: '/icons/icon-96.png',      sizes: '96x96',   type: 'image/png' },
          { src: '/icons/icon-128.png',     sizes: '128x128', type: 'image/png' },
          { src: '/icons/icon-144.png',     sizes: '144x144', type: 'image/png' },
          { src: '/icons/icon-152.png',     sizes: '152x152', type: 'image/png' },
          { src: '/icons/icon-180.png',     sizes: '180x180', type: 'image/png' },
          { src: '/icons/icon-192.png',     sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-256.png',     sizes: '256x256', type: 'image/png' },
          { src: '/icons/icon-384.png',     sizes: '384x384', type: 'image/png' },
          { src: '/icons/icon-512.png',     sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/favicon.svg',            sizes: 'any',     type: 'image/svg+xml', purpose: 'any' },
        ],

        shortcuts: [
          {
            name: 'Donate Food',
            short_name: 'Donate',
            description: 'Log a new food donation',
            url: '/donor/donate',
            icons: [{ src: '/icons/icon-96.png', sizes: '96x96' }],
          },
          {
            name: 'Available Food',
            short_name: 'Browse',
            description: 'Browse available food donations',
            url: '/ngo/available-food',
            icons: [{ src: '/icons/icon-96.png', sizes: '96x96' }],
          },
        ],

        screenshots: [
          {
            src: '/favicon.svg',
            sizes: '540x720',
            type: 'image/svg+xml',
            form_factor: 'narrow',
            label: 'SmartFood AI on mobile',
          },
          {
            src: '/favicon.svg',
            sizes: '1280x800',
            type: 'image/svg+xml',
            form_factor: 'wide',
            label: 'SmartFood AI on desktop',
          },
        ],
      },
    }),

    // ANALYZE=true npm run build → dist/stats.html bundle treemap
    process.env.ANALYZE === 'true' && visualizer({
      filename: 'dist/stats.html',
      gzipSize: true,
      brotliSize: true,
      template: 'treemap',
    }),
  ].filter(Boolean),

  // ── Dev server ──────────────────────────────────────────────────────────────
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        proxyTimeout: 60000,
        timeout: 60000,
      },
    },
  },

  // ── Build ────────────────────────────────────────────────────────────────────
  build: {
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('react-dom'))                                        return 'vendor-react';
          if (id.includes('react-router-dom'))                                 return 'vendor-router';
          if (id.includes('@reduxjs/toolkit') || id.includes('react-redux'))  return 'vendor-redux';
          if (id.includes('framer-motion'))                                    return 'vendor-motion';
          if (id.includes('recharts'))                                         return 'vendor-charts';
          if (id.includes('leaflet'))                                          return 'vendor-maps';
          if (id.includes('lucide-react'))                                     return 'vendor-icons';
          if (id.includes('socket.io-client'))                                 return 'vendor-socket';
          if (id.includes('axios'))                                            return 'vendor-axios';
          if (id.includes('workbox'))                                          return 'vendor-workbox';
          return 'vendor';
        },
      },
    },
  },
})
