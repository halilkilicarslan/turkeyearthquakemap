import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  // Text snapshots do not depend on the operating system.
  snapshotPathTemplate: '{testDir}/snapshots/{arg}{ext}',
  outputDir: 'test-results',
  timeout: 120_000,
  // Lets --shard split the tests of one file.
  fullyParallel: true,
  workers: process.env.CI ? 2 : 1,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 1280, height: 720 },
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    // The Chrome installed on the machine. CHROME_PATH points to another Chromium build.
    ...(process.env.CHROME_PATH ? {} : { channel: 'chrome' }),
    launchOptions: {
      executablePath: process.env.CHROME_PATH,
      // WebGL without a graphics card
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  // One server, two builds. Both run from a subfolder, like on GitHub Pages.
  webServer: {
    command: [
      'npx vite build --mode test --outDir dist-test/test --logLevel warn',
      'npx vite build --outDir dist-test/site --logLevel warn',
      'npx vite preview --outDir dist-test --port 4173 --strictPort',
    ].join(' && '),
    url: 'http://localhost:4173/test/index.html',
    reuseExistingServer: !process.env.CI,
  },
});
