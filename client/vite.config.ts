import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // enable React JSX/TSX compilation 
  plugins: [react()],
  server: {
    // forwards any api requests from Vite to Express
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  build: {
    // outputs production bundle to root 'dist/' so Express and Docker can serve it directly
    outDir: '../dist',
    // ckears previous build before generating new bundle 
    emptyOutDir: true,
  },
});
