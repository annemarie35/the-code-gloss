// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { E2E_DATABASE, prepareE2eDatabase } from '@/integration-tests/support/prepare-database'

const { Client } = pkg

describe('prepareE2eDatabase', () => {
    let container: StartedPostgreSqlContainer

    beforeAll(async () => {
        container = await new PostgreSqlContainer('postgres:16-alpine').start()
    }, 60_000)

    afterAll(async () => {
        await container?.stop()
    })

    const connection = () => ({
        host: container.getHost(),
        port: container.getPort(),
        database: container.getDatabase(),
        user: container.getUsername(),
        password: container.getPassword()
    })

    it('should create the e2e database with the schema, and run again without error', async () => {
        await prepareE2eDatabase(connection())
        await prepareE2eDatabase(connection())

        const client = new Client({ ...connection(), database: E2E_DATABASE })
        await client.connect()
        try {
            const { rows } = await client.query(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
            )
            expect(rows.map((row) => row.table_name)).toEqual(
                expect.arrayContaining(['feed_subscriptions', 'gloses', 'people'])
            )
        } finally {
            await client.end()
        }
    })
})
