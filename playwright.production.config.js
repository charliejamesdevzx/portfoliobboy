import { defineConfig, devices } from '@playwright/test'

// Both the build and the scheduler interception use the same test-only URL.
process.env.TEST_SCHEDULER_URL = 'https://example.com/schedule'

export default defineConfig({
  testDir: './tests/production',
  outputDir: 'test-results-production',
  timeout: 30_000,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Keep the test build separate from Vercel's deployable dist/ directory.
    command: [
      'vite build --outDir dist-playwright',
      'node scripts/prerender_routes.mjs --playwright',
      'vite preview --outDir dist-playwright --host 127.0.0.1 --port 4173 --strictPort',
    ].join(' && '),
    env: {
      PORTFOLIO_BOOKING_URL: process.env.TEST_SCHEDULER_URL,
      VITE_PORTFOLIO_ANALYTICS_ENABLED: 'true',
      VITE_ELEVENLABS_AGENT_ID: 'playwright-test-agent',
      VITE_SUPABASE_URL: '',
      VITE_SUPABASE_ANON_KEY: '',
    },
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
})
