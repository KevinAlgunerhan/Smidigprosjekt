import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    // Under `npm run dev`: send API-kall til Express-serveren.
    proxy: { '/api': 'http://localhost:3000' },
  },
})
