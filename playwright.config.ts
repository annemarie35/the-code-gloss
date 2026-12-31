import { defineConfig, devices } from '@playwright/test'
import { CLAUDE_SERVER_PORT } from './integration-tests/support/claude-server'
import { FEED_SERVER_PORT } from './integration-tests/support/feed-server'
import { OPEN_LIBRARY_SERVER_PORT } from './integration-tests/support/open-library-server'
import { E2E_DATABASE } from './integration-tests/support/prepare-database'
import { CLIENT_IP_HEADER } from './integration-tests/support/test'

const APP_PORT = 3100

export default defineConfig({
    testDir: './integration-tests',
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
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
            command: 'node --import tsx integration-tests/support/claude-server.ts',
            port: CLAUDE_SERVER_PORT,
            reuseExistingServer: false
        },
        {
            command: 'node --import tsx integration-tests/support/open-library-server.ts',
            port: OPEN_LIBRARY_SERVER_PORT,
            reuseExistingServer: false
        },
        {
            command: [
                'node --import tsx integration-tests/support/prepare-database.ts',
                'npx next build',
                `POSTGRESQL_DATABASE=${E2E_DATABASE} READ_ONLY=false CLIENT_IP_HEADER=${CLIENT_IP_HEADER} FEED_READER_ALLOWED_ADDRESSES=127.0.0.1 ANTHROPIC_API_KEY=e2e-fake-key ANTHROPIC_BASE_URL=http://127.0.0.1:${CLAUDE_SERVER_PORT} OPEN_LIBRARY_BASE_URL=http://127.0.0.1:${OPEN_LIBRARY_SERVER_PORT} npx next start -p ${APP_PORT}`
            ].join(' && '),
            url: `http://localhost:${APP_PORT}`,
            reuseExistingServer: false,
            timeout: 180_000
        }
    ]
})
