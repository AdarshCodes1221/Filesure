import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  preview: { port: 14173 },
  // Keep the static NIC tables cacheable across UI builds. The entry module
  // imports them eagerly so the very first lookup also works offline.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'nic', test: /industry(Codes|Classes|Hindi)\.json$/ }],
        },
      },
    },
  },
  test: { include: ['src/**/*.test.ts'] },
  plugins: [react(), tailwindcss()],
})
