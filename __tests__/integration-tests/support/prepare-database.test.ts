// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
    clearFeedSubscriptions,
    clearBooks,
    clearFood,
    clearGloses,
    clearPeople,
    clearQuotes,
    insertFood,
    insertGloses,
    insertPeople,
    insertQuotes,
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
        expect(tables).toEqual(expect.arrayContaining(['feed_subscriptions', 'gloses', 'people', 'quotes']))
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

    const conway = {
        title: "Conway's law",
        description: 'Systems mirror the communication structure of the organisation that designs them.',
        tags: 'Organisation',
        themes: ['ARCHITECTURE'],
        createdAt: '2026-11-25T12:00:00.000Z',
        introductionYear: 1968
    }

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

        await insertGloses(connection(), [conway])

        const rows = await inDatabase(E2E_DATABASE, async (client) => (await client.query('SELECT * FROM gloses')).rows)
        expect(rows).toEqual([
            {
                id: 1,
                title: conway.title,
                description: conway.description,
                tags: conway.tags,
                themes: conway.themes,
                created_at: new Date(conway.createdAt),
                introduction_year: 1968
            }
        ])
    })

    it('should leave the introduction year of a glose empty when it has none', async () => {
        await prepareE2eDatabase(connection())
        await clearGloses(connection())

        await insertGloses(connection(), [tdd])

        const rows = await inDatabase(
            E2E_DATABASE,
            async (client) => (await client.query('SELECT introduction_year FROM gloses')).rows
        )
        expect(rows).toEqual([{ introduction_year: null }])
    })

    const firstNamesOf = (database: string) =>
        inDatabase(database, async (client) => {
            const { rows } = await client.query('SELECT first_name FROM people ORDER BY id')
            return rows.map((row) => row.first_name)
        })

    const ada = {
        firstName: 'Ada',
        lastName: 'Lovelace',
        nickname: 'ada_codes',
        blogUrl: 'https://ada.example.com',
        linkedinUrl: 'https://linkedin.example.com/in/ada',
        biography: 'Wrote the first published program.',
        yearOfBirth: 1815,
        tags: 'Pioneer, Math',
        themes: ['COMPUTER_SCIENCE', 'CRAFT'],
        createdAt: '2026-11-24T12:00:00.000Z'
    }

    it('should insert people in the e2e database only, then clear them there only', async () => {
        await prepareE2eDatabase(connection())
        await inDatabase(connection().database, async (client) => {
            await client.query(readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8'))
            await client.query("INSERT INTO people (first_name) VALUES ('Dev person')")
        })

        await insertPeople(connection(), [ada, { ...ada, firstName: 'Grace' }])

        expect(await firstNamesOf(E2E_DATABASE)).toEqual(['Ada', 'Grace'])
        expect(await firstNamesOf(connection().database)).toEqual(['Dev person'])

        await clearPeople(connection())

        expect(await firstNamesOf(E2E_DATABASE)).toEqual([])
        expect(await firstNamesOf(connection().database)).toEqual(['Dev person'])
    })

    it('should insert every field of a person, and NULL for the missing ones', async () => {
        await prepareE2eDatabase(connection())
        await clearPeople(connection())

        await insertPeople(connection(), [ada, { firstName: 'Grace', tags: 'Compiler', createdAt: ada.createdAt }])

        const rows = await inDatabase(E2E_DATABASE, async (client) => (await client.query('SELECT * FROM people')).rows)
        expect(rows).toEqual([
            {
                id: 1,
                first_name: ada.firstName,
                last_name: ada.lastName,
                nickname: ada.nickname,
                blog_url: ada.blogUrl,
                linkedin_url: ada.linkedinUrl,
                biography: ada.biography,
                year_of_birth: ada.yearOfBirth,
                tags: ada.tags,
                themes: ada.themes,
                created_at: new Date(ada.createdAt)
            },
            {
                id: 2,
                first_name: 'Grace',
                last_name: null,
                nickname: null,
                blog_url: null,
                linkedin_url: null,
                biography: null,
                year_of_birth: null,
                tags: 'Compiler',
                themes: [],
                created_at: new Date(ada.createdAt)
            }
        ])
    })

    const authorsOf = (database: string) =>
        inDatabase(database, async (client) => {
            const { rows } = await client.query('SELECT author FROM quotes ORDER BY id')
            return rows.map((row) => row.author)
        })

    const ritchie = {
        text: 'The only way to learn a new programming language is by writing programs in it.',
        author: 'Dennis Ritchie',
        source: 'The C Programming Language',
        year: 1978,
        tags: 'C, Langage',
        themes: ['COMPUTER_SCIENCE', 'CRAFT'],
        createdAt: '2026-11-24T12:00:00.000Z'
    }

    it('should insert quotes in the e2e database only, then clear them there only', async () => {
        await prepareE2eDatabase(connection())
        await inDatabase(connection().database, async (client) => {
            await client.query(readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8'))
            await client.query(
                "INSERT INTO quotes (text, author, created_at) VALUES ('Dev quote', 'Dev author', now())"
            )
        })

        await insertQuotes(connection(), [ritchie, { ...ritchie, author: 'Brian Kernighan' }])

        expect(await authorsOf(E2E_DATABASE)).toEqual(['Dennis Ritchie', 'Brian Kernighan'])
        expect(await authorsOf(connection().database)).toEqual(['Dev author'])

        await clearQuotes(connection())

        expect(await authorsOf(E2E_DATABASE)).toEqual([])
        expect(await authorsOf(connection().database)).toEqual(['Dev author'])
    })

    it('should insert every field of a quote, and NULL for the missing ones', async () => {
        await prepareE2eDatabase(connection())
        await clearQuotes(connection())

        await insertQuotes(connection(), [
            ritchie,
            { text: 'Talk is cheap. Show me the code.', author: 'Linus Torvalds', createdAt: ritchie.createdAt }
        ])

        const rows = await inDatabase(E2E_DATABASE, async (client) => (await client.query('SELECT * FROM quotes')).rows)
        expect(rows).toEqual([
            {
                id: 1,
                text: ritchie.text,
                author: ritchie.author,
                source: ritchie.source,
                year: ritchie.year,
                tags: ritchie.tags,
                themes: ritchie.themes,
                created_at: new Date(ritchie.createdAt)
            },
            {
                id: 2,
                text: 'Talk is cheap. Show me the code.',
                author: 'Linus Torvalds',
                source: null,
                year: null,
                tags: null,
                themes: [],
                created_at: new Date(ritchie.createdAt)
            }
        ])
    })

    const foodTitlesOf = (database: string) =>
        inDatabase(database, async (client) =>
            (await client.query('SELECT title FROM food ORDER BY id')).rows.map(({ title }) => title)
        )

    const isTddDead = {
        title: 'Is TDD dead?',
        url: 'https://martinfowler.com/articles/is-tdd-dead/',
        mediaType: 'VIDEO' as const,
        description: 'Une série de conversations',
        author: 'Martin Fowler',
        tags: 'TDD',
        themes: ['TEST'],
        createdAt: '2026-12-28T10:00:00.000Z'
    }

    it('should clear the books and their covers of the e2e database only', async () => {
        await prepareE2eDatabase(connection())
        const bookCount = (database: string) =>
            inDatabase(
                database,
                async (client) => (await client.query('SELECT count(*)::int AS count FROM books')).rows[0].count
            )
        await inDatabase(connection().database, async (client) => {
            await client.query(readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8'))
            await client.query('TRUNCATE books RESTART IDENTITY CASCADE')
            await client.query("INSERT INTO books (isbn, title) VALUES ('9780321146533', 'Dev book')")
        })
        await inDatabase(E2E_DATABASE, async (client) => {
            await client.query("INSERT INTO books (isbn, title) VALUES ('9780321125217', 'Domain-Driven Design')")
            await client.query(
                "INSERT INTO book_covers (book_id, content_type, bytes) VALUES ((SELECT max(id) FROM books), 'image/png', '\\x89504e47')"
            )
        })

        await clearBooks(connection())

        expect(await bookCount(E2E_DATABASE)).toBe(0)
        expect(
            await inDatabase(E2E_DATABASE, async (client) => (await client.query('SELECT * FROM book_covers')).rows)
        ).toEqual([])
        expect(await bookCount(connection().database)).toBe(1)
    })

    it('should insert the food items into the e2e database only, and clear them with their thumbnails', async () => {
        await prepareE2eDatabase(connection())
        await clearFood(connection())
        await inDatabase(connection().database, async (client) => {
            await client.query(readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8'))
            await client.query('TRUNCATE food RESTART IDENTITY CASCADE')
            await client.query("INSERT INTO food (title, url) VALUES ('Dev link', 'https://dev.test')")
        })

        await insertFood(connection(), [isTddDead])
        await inDatabase(E2E_DATABASE, (client) =>
            client.query(
                "INSERT INTO food_thumbnails (food_id, content_type, bytes) VALUES (1, 'image/png', '\\x89504e47')"
            )
        )

        expect(await foodTitlesOf(E2E_DATABASE)).toEqual(['Is TDD dead?'])
        expect(await foodTitlesOf(connection().database)).toEqual(['Dev link'])

        await clearFood(connection())

        expect(await foodTitlesOf(E2E_DATABASE)).toEqual([])
        expect(
            await inDatabase(E2E_DATABASE, async (client) => (await client.query('SELECT * FROM food_thumbnails')).rows)
        ).toEqual([])
        expect(await foodTitlesOf(connection().database)).toEqual(['Dev link'])
    })

    it('should insert every field of a food item, created and updated at the same date, NULL for the missing ones', async () => {
        await prepareE2eDatabase(connection())
        await clearFood(connection())

        await insertFood(connection(), [
            isTddDead,
            {
                title: 'Out of the Tar Pit',
                url: 'https://curtclifton.net/papers/MoseleyMarks06a.pdf',
                mediaType: 'ARTICLE',
                createdAt: isTddDead.createdAt
            }
        ])

        const rows = await inDatabase(
            E2E_DATABASE,
            async (client) => (await client.query('SELECT * FROM food ORDER BY id')).rows
        )
        expect(rows).toEqual([
            {
                id: 1,
                title: isTddDead.title,
                url: isTddDead.url,
                description: isTddDead.description,
                author: isTddDead.author,
                media_type: 'VIDEO',
                tags: 'TDD',
                themes: ['TEST'],
                created_at: new Date(isTddDead.createdAt),
                updated_at: new Date(isTddDead.createdAt)
            },
            {
                id: 2,
                title: 'Out of the Tar Pit',
                url: 'https://curtclifton.net/papers/MoseleyMarks06a.pdf',
                description: null,
                author: null,
                media_type: 'ARTICLE',
                tags: null,
                themes: [],
                created_at: new Date(isTddDead.createdAt),
                updated_at: new Date(isTddDead.createdAt)
            }
        ])
    })
})
