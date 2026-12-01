import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: false },
  build: {
    rollupOptions: {
      // two pages: the site and /legal.html (privacy, terms, refunds, credits)
      input: { main: 'index.html', legal: 'legal.html' },
    },
  },
})
