import { defineConfig, devices } from '@playwright/test';

const viewports = [
  { name: 'mobile-390', viewport: { width: 390, height: 844 } },
  { name: 'tablet-820', viewport: { width: 820, height: 1180 } },
  { name: 'desktop-1280', viewport: { width: 1280, height: 900 } },
  { name: 'wide-1920', viewport: { width: 1920, height: 1080 } }
];

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome']
  },
  projects: viewports.map(({ name, viewport }) => ({ name, use: { viewport } })),
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173',
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' },
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 30000
  }
});
