import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Mock the Vercel KV API endpoint for local development
    // Only proxy if we have a real backend, otherwise let Vite handle it or return 404
    // For now, removing the circular proxy that might cause infinite loops or blank screens
    proxy: {
      '/api_stalled': {
        target: 'http://localhost:5173',
        changeOrigin: true
      }
    }
  }
})
