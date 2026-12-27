import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:14173',
    viewport: { width: 1440, height: 900 },
    ...(process.platform === 'win32' ? { channel: 'msedge' } : {}),
    screenshot: 'only-on-failure',
    actionTimeout: 5000,
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 14173 --strictPort',
    url: 'http://127.0.0.1:14173',
  },
})
