import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'supabase', test: /node_modules\/@supabase/ },
            { name: 'react-vendor', test: /node_modules\/(react|react-dom|react-router|@tanstack)/ },
          ],
        },
      },
    },
  },
})
