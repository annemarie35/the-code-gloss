// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { spawn } from 'child_process'
import { once } from 'events'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const { Pool } = pkg

const runMigrate = async (databaseUrl: string) => {
    const child = spawn(process.execPath, ['infra/database/scripts/migrate.ts'], {
        env: { PATH: process.env.PATH ?? '', NODE_ENV: 'test', DATABASE_URL: databaseUrl }
    })
    let output = ''
    child.stdout.on('data', (chunk) => (output += chunk))
    child.stderr.on('data', (chunk) => (output += chunk))
    const [code] = await once(child, 'exit')
    return { code, output }
}

describe('node infra/database/scripts/migrate.ts', () => {
    let container: StartedPostgreSqlContainer

    beforeAll(async () => {
        container = await new PostgreSqlContainer('postgres:16-alpine').start()
    }, 120_000)

    afterAll(async () => {
        await container?.stop()
    })

    it('should create the tables, and run again on a migrated database without error', async () => {
        const first = await runMigrate(container.getConnectionUri())
        const second = await runMigrate(container.getConnectionUri())

        expect(first.code, first.output).toBe(0)
        expect(second.code, second.output).toBe(0)
        const pool = new Pool({ connectionString: container.getConnectionUri() })
        try {
            const { rows } = await pool.query(
                `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`
            )
            expect(rows.map((row) => row.table_name)).toEqual(
                expect.arrayContaining(['feed_subscriptions', 'gloses', 'people'])
            )
        } finally {
            await pool.end()
        }
    }, 60_000)

    it('should exit with an error when the database cannot be reached', async () => {
        const { code, output } = await runMigrate('postgres://nobody:nothing@127.0.0.1:1/none')

        expect(code).toBe(1)
        expect(output).toContain('migrations failed')
    }, 30_000)
})
