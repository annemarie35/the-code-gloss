// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { clearFeedSubscriptions, E2E_DATABASE, prepareE2eDatabase } from '@/integration-tests/support/prepare-database'

const { Client } = pkg

describe('e2e database', () => {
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

    const inDatabase = async <T>(database: string, run: (client: pkg.Client) => Promise<T>): Promise<T> => {
        const client = new Client({ ...connection(), database })
        await client.connect()
        try {
            return await run(client)
        } finally {
            await client.end()
        }
    }

    const subscribe = (database: string) =>
        inDatabase(database, (client) =>
            client.query(
                "INSERT INTO feed_subscriptions (url, created_at) VALUES ('http://127.0.0.1:4100/craft-feed.xml', now())"
            )
        )

    const countSubscriptions = (database: string) =>
        inDatabase(database, async (client) => {
            const { rows } = await client.query('SELECT count(*)::int AS count FROM feed_subscriptions')
            return rows[0].count
        })

    it('should create the e2e database with the schema, and run again without error', async () => {
        await prepareE2eDatabase(connection())
        await prepareE2eDatabase(connection())

        const tables = await inDatabase(E2E_DATABASE, async (client) => {
            const { rows } = await client.query(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
            )
            return rows.map((row) => row.table_name)
        })
        expect(tables).toEqual(expect.arrayContaining(['feed_subscriptions', 'gloses', 'people']))
    })

    it('should clear the subscriptions of the e2e database only, whatever database the connection names', async () => {
        await prepareE2eDatabase(connection())
        await inDatabase(connection().database, (client) =>
            client.query(readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8'))
        )
        await subscribe(E2E_DATABASE)
        await subscribe(connection().database)

        await clearFeedSubscriptions(connection())

        expect(await countSubscriptions(E2E_DATABASE)).toBe(0)
        expect(await countSubscriptions(connection().database)).toBe(1)
    })
})
