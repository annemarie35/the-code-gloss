import { defineConfig, devices } from '@playwright/test'
import { FEED_SERVER_PORT } from './integration-tests/support/feed-server'
import { E2E_DATABASE } from './integration-tests/support/prepare-database'

const APP_PORT = 3100

export default defineConfig({
    testDir: './integration-tests',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: 'list',
    use: {
        baseURL: `http://localhost:${APP_PORT}`,
        trace: 'on-first-retry'
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] }
        }
    ],
    webServer: [
        {
            command: 'node --import tsx integration-tests/support/feed-server.ts',
            url: `http://127.0.0.1:${FEED_SERVER_PORT}/craft-feed.xml`,
            reuseExistingServer: false
        },
        {
            command: [
                'node --import tsx integration-tests/support/prepare-database.ts',
                'npx next build',
                `POSTGRESQL_DATABASE=${E2E_DATABASE} FEED_READER_ALLOWED_ADDRESSES=127.0.0.1 npx next start -p ${APP_PORT}`
            ].join(' && '),
            url: `http://localhost:${APP_PORT}`,
            reuseExistingServer: false,
            timeout: 180_000
        }
    ]
})
