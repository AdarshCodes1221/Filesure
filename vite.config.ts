import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  test: { include: ['src/**/*.test.ts'] },
  plugins: [react(), tailwindcss()],
})
