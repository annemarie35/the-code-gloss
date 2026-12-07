// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
    clearFeedSubscriptions,
    clearGloses,
    insertGloses,
    E2E_DATABASE,
    prepareE2eDatabase
} from '@/integration-tests/support/prepare-database'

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

    const titlesOf = (database: string) =>
        inDatabase(database, async (client) => {
            const { rows } = await client.query('SELECT title FROM gloses ORDER BY id')
            return rows.map((row) => row.title)
        })

    const tdd = {
        title: 'TDD',
        description: 'Write a failing test first.',
        tags: 'Test, Craft',
        themes: ['CRAFT', 'TEST'],
        createdAt: '2026-11-24T12:00:00.000Z'
    }

    it('should insert gloses in the e2e database only, then clear them there only', async () => {
        await prepareE2eDatabase(connection())
        await inDatabase(connection().database, async (client) => {
            await client.query(readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8'))
            await client.query("INSERT INTO gloses (title) VALUES ('Dev glose')")
        })

        await insertGloses(connection(), [tdd, { ...tdd, title: 'Mechanical sympathy' }])

        expect(await titlesOf(E2E_DATABASE)).toEqual(['TDD', 'Mechanical sympathy'])
        expect(await titlesOf(connection().database)).toEqual(['Dev glose'])

        await clearGloses(connection())

        expect(await titlesOf(E2E_DATABASE)).toEqual([])
        expect(await titlesOf(connection().database)).toEqual(['Dev glose'])
    })

    it('should insert every field of a glose', async () => {
        await prepareE2eDatabase(connection())
        await clearGloses(connection())

        await insertGloses(connection(), [tdd])

        const rows = await inDatabase(E2E_DATABASE, async (client) => (await client.query('SELECT * FROM gloses')).rows)
        expect(rows).toEqual([
            {
                id: 1,
                title: tdd.title,
                description: tdd.description,
                tags: tdd.tags,
                themes: tdd.themes,
                created_at: new Date(tdd.createdAt)
            }
        ])
    })
})
