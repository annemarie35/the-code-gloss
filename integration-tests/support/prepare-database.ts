import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { pathToFileURL } from 'url'

const { Client } = pkg

export const E2E_DATABASE = 'code_gloss_e2e'

type Connection = { host?: string; port?: number; database?: string; user?: string; password?: string }

export type E2eGlose = { title: string; description: string; tags: string; themes: string[]; createdAt: string }

const MIGRATIONS = resolve(import.meta.dirname, '../../infra/database/scripts/migrations.sql')

const withClient = async (connection: Connection, run: (client: pkg.Client) => Promise<unknown>) => {
    const client = new Client(connection)
    await client.connect()
    try {
        await run(client)
    } finally {
        await client.end()
    }
}

export const prepareE2eDatabase = async (connection: Connection) => {
    await withClient(connection, async (client) => {
        const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [E2E_DATABASE])
        if (rowCount === 0) await client.query(`CREATE DATABASE ${E2E_DATABASE}`)
    })
    await withClient({ ...connection, database: E2E_DATABASE }, (client) =>
        client.query(readFileSync(MIGRATIONS, 'utf-8'))
    )
}

export const clearFeedSubscriptions = (connection: Connection) =>
    withClient({ ...connection, database: E2E_DATABASE }, (client) =>
        client.query('TRUNCATE feed_subscriptions RESTART IDENTITY')
    )

export const clearGloses = (connection: Connection) =>
    withClient({ ...connection, database: E2E_DATABASE }, (client) => client.query('TRUNCATE gloses RESTART IDENTITY'))

export const insertGloses = (connection: Connection, gloses: E2eGlose[]) =>
    withClient({ ...connection, database: E2E_DATABASE }, async (client) => {
        for (const { title, description, tags, themes, createdAt } of gloses) {
            await client.query(
                'INSERT INTO gloses (title, description, tags, themes, created_at) VALUES ($1, $2, $3, $4, $5)',
                [title, description, tags, themes, createdAt]
            )
        }
    })

export const connectionFromEnvironment = (): Connection => ({
    host: process.env.POSTGRESQL_HOST,
    port: Number(process.env.POSTGRESQL_PORT),
    database: process.env.POSTGRESQL_DATABASE,
    user: process.env.POSTGRESQL_USERNAME,
    password: process.env.POSTGRESQL_PASSWORD
})

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    prepareE2eDatabase(connectionFromEnvironment()).catch((error) => {
        console.error(error)
        process.exitCode = 1
    })
}
