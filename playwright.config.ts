import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3107',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: process.platform === 'win32' ? { channel: 'msedge' } : {},
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: 'npm run start -- --hostname 0.0.0.0 --port 3107',
    url: 'http://localhost:3107/api/health',
    reuseExistingServer: false,
    timeout: 60000,
  },
});
