import { defineConfig } from '@playwright/test';
import { join } from 'node:path';

const baseURL = 'http://127.0.0.1:31861';

export default defineConfig({
  testDir: './e2e',
  outputDir: '.next/test-results',
  workers: 1,
  use: { baseURL, channel: 'chrome' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 940 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: 'npm run start -- -p 31861',
    url: baseURL,
    env: { TRAINETIC_MODE: 'local', TRAINETIC_DATA_DIR: join(process.cwd(), '.next', `ui-data-${process.pid}`) },
    reuseExistingServer: false,
  },
});
