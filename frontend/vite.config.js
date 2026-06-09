import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  // ── Development server ──────────────────────────────────────────────────────
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },

  // ── Production build optimizations ─────────────────────────────────────────
  build: {
    // Raise warning threshold — project bundles several heavy libraries
    chunkSizeWarningLimit: 800,

    rolldownOptions: {
      output: {
        // Vite 8 / Rolldown requires manualChunks as a function.
        // Splits heavy libraries into separate chunks so browsers can cache
        // them independently of application code.
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('react-dom')) return 'vendor-react';
          if (id.includes('react-router-dom')) return 'vendor-router';
          if (id.includes('@reduxjs/toolkit') || id.includes('react-redux')) return 'vendor-redux';
          if (id.includes('framer-motion')) return 'vendor-motion';
          if (id.includes('recharts')) return 'vendor-charts';
          if (id.includes('leaflet')) return 'vendor-maps';
          if (id.includes('lucide-react')) return 'vendor-icons';
          if (id.includes('socket.io-client')) return 'vendor-socket';
          if (id.includes('axios')) return 'vendor-axios';
          return 'vendor';
        },
      },
    },
  },
})
