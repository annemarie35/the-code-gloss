import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
    plugins: [react()],
    resolve: {
        tsconfigPaths: true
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
        setupFiles: ['setup-tests.ts']
    }
})
