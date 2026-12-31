import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { pathToFileURL } from 'url'

const { Client } = pkg

export const E2E_DATABASE = 'code_gloss_e2e'

type Connection = { host?: string; port?: number; database?: string; user?: string; password?: string }

export type E2eGlose = {
    title: string
    description: string
    tags: string
    themes: string[]
    createdAt: string
    introductionYear?: number
}

export type E2ePerson = {
    firstName: string
    lastName?: string
    nickname?: string
    blogUrl?: string
    linkedinUrl?: string
    biography?: string
    yearOfBirth?: number
    tags: string
    themes?: string[]
    createdAt: string
}

export type E2eQuote = {
    text: string
    author: string
    source?: string
    year?: number
    tags?: string
    themes?: string[]
    createdAt: string
}

export type E2eFoodItem = {
    title: string
    url: string
    mediaType: 'ARTICLE' | 'VIDEO' | 'PODCAST' | 'OTHER'
    description?: string
    author?: string
    tags?: string
    themes?: string[]
    createdAt: string
}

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
        for (const { title, description, tags, themes, createdAt, introductionYear } of gloses) {
            await client.query(
                'INSERT INTO gloses (title, description, tags, themes, created_at, introduction_year) VALUES ($1, $2, $3, $4, $5, $6)',
                [title, description, tags, themes, createdAt, introductionYear ?? null]
            )
        }
    })

export const clearPeople = (connection: Connection) =>
    withClient({ ...connection, database: E2E_DATABASE }, (client) => client.query('TRUNCATE people RESTART IDENTITY'))

export const insertPeople = (connection: Connection, people: E2ePerson[]) =>
    withClient({ ...connection, database: E2E_DATABASE }, async (client) => {
        for (const person of people) {
            await client.query(
                `INSERT INTO people
                    (first_name, last_name, nickname, blog_url, linkedin_url, biography, year_of_birth, tags, themes, created_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
                [
                    person.firstName,
                    person.lastName,
                    person.nickname,
                    person.blogUrl,
                    person.linkedinUrl,
                    person.biography,
                    person.yearOfBirth,
                    person.tags,
                    person.themes ?? [],
                    person.createdAt
                ]
            )
        }
    })

export const clearQuotes = (connection: Connection) =>
    withClient({ ...connection, database: E2E_DATABASE }, (client) => client.query('TRUNCATE quotes RESTART IDENTITY'))

export const insertQuotes = (connection: Connection, quotes: E2eQuote[]) =>
    withClient({ ...connection, database: E2E_DATABASE }, async (client) => {
        for (const { text, author, source, year, tags, themes, createdAt } of quotes) {
            await client.query(
                'INSERT INTO quotes (text, author, source, year, tags, themes, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
                [text, author, source ?? null, year ?? null, tags ?? null, themes ?? [], createdAt]
            )
        }
    })

export const clearFood = (connection: Connection) =>
    withClient({ ...connection, database: E2E_DATABASE }, (client) =>
        client.query('TRUNCATE food, food_thumbnails RESTART IDENTITY')
    )

export const insertFood = (connection: Connection, food: E2eFoodItem[]) =>
    withClient({ ...connection, database: E2E_DATABASE }, async (client) => {
        for (const { title, url, mediaType, description, author, tags, themes, createdAt } of food) {
            await client.query(
                `INSERT INTO food (title, url, description, author, media_type, tags, themes, created_at, updated_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)`,
                [title, url, description ?? null, author ?? null, mediaType, tags ?? null, themes ?? [], createdAt]
            )
        }
    })

export const clearBooks = (connection: Connection) =>
    withClient({ ...connection, database: E2E_DATABASE }, (client) =>
        client.query('TRUNCATE books, book_covers RESTART IDENTITY')
    )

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
