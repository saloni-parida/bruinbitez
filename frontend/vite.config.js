import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
const apiUrl = process.env.BRUINBITEZ_API_URL ?? 'http://localhost:3000'

export default defineConfig({
  plugins: [react()],
    server: {
    proxy: {
      '/signup': apiUrl,
      '/login': apiUrl,
      '/api': apiUrl,
      '/socket.io': { target: apiUrl, ws: true },
    },
  },
})
