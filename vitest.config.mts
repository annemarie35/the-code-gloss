import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const UNREACHABLE_DATABASE_URL = 'postgresql://unit-tests@127.0.0.1:1/no-database-in-unit-tests'

export default defineConfig({
    plugins: [react()],
    resolve: {
        tsconfigPaths: true,
        alias: [
            {
                find: '#swagger-ui',
                replacement: fileURLToPath(
                    new URL('./node_modules/swagger-ui-react/swagger-ui-es-bundle-core.js', import.meta.url)
                )
            }
        ]
    },
    test: {
        exclude: [
            'integration-tests/**',
            '__tests__/integration-tests/support/prepare-database.test.ts',
            '**/node_modules/**',
            '**/dist/**',
            '**/.{idea,git,cache,output,temp}/**',
            '__tests__/infra/**/!(create_gloses_and_seeds|connectionPool).test.ts',
            '__tests__/src/infrastructure/postgres/**',
            '__tests__/src/mcp/**/*.process.test.ts',
            '.agents/**',
            '.claude/**',
            '.stryker-tmp/**'
        ],
        environment: 'jsdom',
        env: { DATABASE_URL: UNREACHABLE_DATABASE_URL },
        setupFiles: ['setup-tests.ts'],
        server: { deps: { inline: ['swagger-ui-react'] } }
    }
})
