// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const { Client, Pool } = pkg

const MIGRATIONS = readFileSync(
    resolve(import.meta.dirname, '../../../../infra/database/scripts/migrations.sql'),
    'utf-8'
)

const runMigrations = async (databaseUrl: string) => {
    const client = new Client({ connectionString: databaseUrl })
    await client.connect()
    try {
        await client.query(MIGRATIONS)
    } finally {
        await client.end()
    }
}

describe('infra/database/scripts/migrations.sql', () => {
    let container: StartedPostgreSqlContainer

    beforeAll(async () => {
        container = await new PostgreSqlContainer('postgres:16-alpine').start()
    }, 120_000)

    afterAll(async () => {
        await container?.stop()
    })

    it('should create the tables, and run again on a migrated database without error', async () => {
        await runMigrations(container.getConnectionUri())
        await runMigrations(container.getConnectionUri())

        const pool = new Pool({ connectionString: container.getConnectionUri() })
        try {
            const { rows } = await pool.query(
                `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`
            )
            expect(rows.map((row) => row.table_name)).toEqual(
                expect.arrayContaining([
                    'book_covers',
                    'books',
                    'feed_subscriptions',
                    'food',
                    'food_thumbnails',
                    'gloses',
                    'people',
                    'quotes'
                ])
            )
        } finally {
            await pool.end()
        }
    }, 60_000)

    it('should create the quotes with an optional source and year, and refuse a quote without text, author or creation date, or a year below 1', async () => {
        await runMigrations(container.getConnectionUri())
        const pool = new Pool({ connectionString: container.getConnectionUri() })
        try {
            await pool.query(
                `INSERT INTO quotes (text, author, created_at) VALUES ('Talk is cheap', 'Linus Torvalds', now())`
            )
            await pool.query(
                `INSERT INTO quotes (text, author, source, year, created_at) VALUES ('Le seul moyen…', 'Dennis Ritchie', 'The C Programming Language', 1978, now())`
            )
            const { rows } = await pool.query('SELECT text, author, source, year FROM quotes ORDER BY id')
            expect(rows).toEqual([
                { text: 'Talk is cheap', author: 'Linus Torvalds', source: null, year: null },
                { text: 'Le seul moyen…', author: 'Dennis Ritchie', source: 'The C Programming Language', year: 1978 }
            ])
            await expect(
                pool.query(`INSERT INTO quotes (author, created_at) VALUES ('Linus Torvalds', now())`)
            ).rejects.toThrow('null value in column "text"')
            await expect(
                pool.query(`INSERT INTO quotes (text, created_at) VALUES ('Talk is cheap', now())`)
            ).rejects.toThrow('null value in column "author"')
            await expect(
                pool.query(`INSERT INTO quotes (text, author) VALUES ('Talk is cheap', 'Linus Torvalds')`)
            ).rejects.toThrow('null value in column "created_at"')
            await expect(
                pool.query(`INSERT INTO quotes (text, author, year, created_at) VALUES ('Nothing', 'Nobody', 0, now())`)
            ).rejects.toThrow('quotes_year_check')
        } finally {
            await pool.end()
        }
    }, 60_000)

    it('should add an optional introduction year to the existing gloses, and refuse a year below 1', async () => {
        const admin = new Pool({ connectionString: container.getConnectionUri() })
        await admin.query('CREATE DATABASE before_introduction_year')
        await admin.end()
        const databaseUrl = container.getConnectionUri().replace(/\/[^/]+$/, '/before_introduction_year')
        const pool = new Pool({ connectionString: databaseUrl })
        try {
            await pool.query(
                `CREATE TABLE gloses (id SERIAL PRIMARY KEY, description varchar(500), title varchar(100), tags varchar(200), created_at timestamp with time zone)`
            )
            await pool.query(`INSERT INTO gloses (title) VALUES ('Coupling')`)

            await runMigrations(databaseUrl)
            await runMigrations(databaseUrl)

            const { rows } = await pool.query('SELECT title, introduction_year FROM gloses')
            expect(rows).toEqual([{ title: 'Coupling', introduction_year: null }])
            await pool.query(`INSERT INTO gloses (title, introduction_year) VALUES ('Connascence', 1992)`)
            await expect(
                pool.query(`INSERT INTO gloses (title, introduction_year) VALUES ('Nothing', 0)`)
            ).rejects.toThrow('gloses_introduction_year_check')
        } finally {
            await pool.end()
        }
    }, 60_000)

    it('should give the existing quotes no tags and no themes, then refuse an unknown or missing theme', async () => {
        const admin = new Pool({ connectionString: container.getConnectionUri() })
        await admin.query('CREATE DATABASE before_quote_themes')
        await admin.end()
        const databaseUrl = container.getConnectionUri().replace(/\/[^/]+$/, '/before_quote_themes')
        const pool = new Pool({ connectionString: databaseUrl })
        try {
            await pool.query(
                `CREATE TABLE quotes (id SERIAL PRIMARY KEY, text VARCHAR(2000) NOT NULL, author VARCHAR(200) NOT NULL, source VARCHAR(500), year SMALLINT, created_at TIMESTAMP WITH TIME ZONE NOT NULL)`
            )
            await pool.query(
                `INSERT INTO quotes (text, author, created_at) VALUES ('Talk is cheap', 'Linus Torvalds', now())`
            )

            await runMigrations(databaseUrl)
            await runMigrations(databaseUrl)

            await pool.query(
                `INSERT INTO quotes (text, author, tags, themes, created_at) VALUES ('Beware of bugs', 'Donald E. Knuth', 'Proof, Testing', ARRAY['TEST', 'COMPUTER_SCIENCE'], now())`
            )
            const { rows } = await pool.query('SELECT author, tags, themes FROM quotes ORDER BY id')
            expect(rows).toEqual([
                { author: 'Linus Torvalds', tags: null, themes: [] },
                { author: 'Donald E. Knuth', tags: 'Proof, Testing', themes: ['TEST', 'COMPUTER_SCIENCE'] }
            ])
            await expect(
                pool.query(
                    `INSERT INTO quotes (text, author, themes, created_at) VALUES ('Nothing', 'Nobody', ARRAY['FOO'], now())`
                )
            ).rejects.toThrow('quotes_themes_check')
            await expect(
                pool.query(
                    `INSERT INTO quotes (text, author, themes, created_at) VALUES ('Nothing', 'Nobody', NULL, now())`
                )
            ).rejects.toThrow('null value in column "themes"')
            await expect(
                pool.query(
                    `INSERT INTO quotes (text, author, tags, created_at) VALUES ('Nothing', 'Nobody', $1, now())`,
                    ['a'.repeat(201)]
                )
            ).rejects.toThrow('value too long')
        } finally {
            await pool.end()
        }
    }, 60_000)

    it('should give the existing people no themes, then refuse an unknown or missing theme', async () => {
        const admin = new Pool({ connectionString: container.getConnectionUri() })
        await admin.query('CREATE DATABASE before_people_themes')
        await admin.end()
        const databaseUrl = container.getConnectionUri().replace(/\/[^/]+$/, '/before_people_themes')
        const pool = new Pool({ connectionString: databaseUrl })
        try {
            await pool.query(
                `CREATE TABLE people (id SERIAL PRIMARY KEY, first_name VARCHAR(100), last_name VARCHAR(100), nickname VARCHAR(100), blog_url VARCHAR(500), linkedin_url VARCHAR(500), biography TEXT, year_of_birth SMALLINT, tags VARCHAR(200), created_at TIMESTAMP WITH TIME ZONE)`
            )
            await pool.query(`INSERT INTO people (first_name, last_name, tags) VALUES ('Ada', 'Lovelace', 'Pioneer')`)

            await runMigrations(databaseUrl)
            await runMigrations(databaseUrl)

            await pool.query(
                `INSERT INTO people (first_name, last_name, tags, themes) VALUES ('Kent', 'Beck', 'Testing', ARRAY['TEST', 'CRAFT'])`
            )
            const { rows } = await pool.query('SELECT first_name, themes FROM people ORDER BY id')
            expect(rows).toEqual([
                { first_name: 'Ada', themes: [] },
                { first_name: 'Kent', themes: ['TEST', 'CRAFT'] }
            ])
            await expect(
                pool.query(`INSERT INTO people (first_name, themes) VALUES ('Nobody', ARRAY['FOO'])`)
            ).rejects.toThrow('people_themes_check')
            await expect(pool.query(`INSERT INTO people (first_name, themes) VALUES ('Nobody', NULL)`)).rejects.toThrow(
                'null value in column "themes"'
            )
        } finally {
            await pool.end()
        }
    }, 60_000)

    it('should date a food item at its creation, default to an article, and refuse an unknown media type or theme', async () => {
        await runMigrations(container.getConnectionUri())
        const pool = new Pool({ connectionString: container.getConnectionUri() })
        try {
            const { rows } = await pool.query(
                `INSERT INTO food (title, url) VALUES ('Is TDD dead?', 'https://martinfowler.com') RETURNING media_type, themes, created_at = updated_at AS same_dates`
            )
            expect(rows).toEqual([{ media_type: 'ARTICLE', themes: [], same_dates: true }])

            await expect(
                pool.query(`INSERT INTO food (title, url, media_type) VALUES ('a', 'https://a.test', 'BOOK')`)
            ).rejects.toThrow('food_media_type_check')
            await expect(
                pool.query(`INSERT INTO food (title, url, themes) VALUES ('a', 'https://a.test', ARRAY['COOKING'])`)
            ).rejects.toThrow('food_themes_check')
            await expect(pool.query(`INSERT INTO food (url) VALUES ('https://a.test')`)).rejects.toThrow('title')
            await expect(pool.query(`INSERT INTO food (title) VALUES ('a')`)).rejects.toThrow('url')
        } finally {
            await pool.end()
        }
    }, 60_000)

    it('should keep one thumbnail of 1 MiB at most per food item, of an accepted type, deleted with its item', async () => {
        await runMigrations(container.getConnectionUri())
        const pool = new Pool({ connectionString: container.getConnectionUri() })
        try {
            const {
                rows: [{ id }]
            } = await pool.query(`INSERT INTO food (title, url) VALUES ('a', 'https://a.test') RETURNING id`)
            await pool.query(
                `INSERT INTO food_thumbnails (food_id, content_type, bytes) VALUES ($1, 'image/png', $2)`,
                [id, Buffer.alloc(1024 * 1024)]
            )

            await expect(
                pool.query(`INSERT INTO food_thumbnails (food_id, content_type, bytes) VALUES ($1, 'image/png', $2)`, [
                    id,
                    Buffer.from([1])
                ])
            ).rejects.toThrow('food_thumbnails_pkey')
            await expect(
                pool.query(
                    `INSERT INTO food_thumbnails (food_id, content_type, bytes) VALUES ((SELECT max(id) FROM food), 'image/svg+xml', $1)`,
                    [Buffer.from([1])]
                )
            ).rejects.toThrow('food_thumbnails_content_type_check')
            const {
                rows: [{ id: other }]
            } = await pool.query(`INSERT INTO food (title, url) VALUES ('b', 'https://b.test') RETURNING id`)
            await expect(
                pool.query(`INSERT INTO food_thumbnails (food_id, content_type, bytes) VALUES ($1, 'image/png', $2)`, [
                    other,
                    Buffer.alloc(1024 * 1024 + 1)
                ])
            ).rejects.toThrow('food_thumbnails_size_check')
            await expect(
                pool.query(`INSERT INTO food_thumbnails (food_id, content_type, bytes) VALUES (-1, 'image/png', $1)`, [
                    Buffer.from([1])
                ])
            ).rejects.toThrow('food_thumbnails_food_id_fkey')

            await pool.query('DELETE FROM food WHERE id = $1', [id])
            const { rows } = await pool.query('SELECT food_id FROM food_thumbnails WHERE food_id = $1', [id])
            expect(rows).toEqual([])
        } finally {
            await pool.end()
        }
    }, 60_000)

    it('should date a book at its creation and refuse a duplicate ISBN, an ISBN that is not an ISBN-13 or an unknown theme', async () => {
        await runMigrations(container.getConnectionUri())
        const pool = new Pool({ connectionString: container.getConnectionUri() })
        try {
            const { rows } = await pool.query(
                `INSERT INTO books (isbn, title) VALUES ('9780321125217', 'Domain-Driven Design') RETURNING themes, created_at = updated_at AS same_dates`
            )
            expect(rows).toEqual([{ themes: [], same_dates: true }])

            await expect(
                pool.query(`INSERT INTO books (isbn, title) VALUES ('9780321125217', 'Domain-Driven Design')`)
            ).rejects.toThrow('books_isbn_key')
            await expect(pool.query(`INSERT INTO books (isbn, title) VALUES ('0321125215', 'a')`)).rejects.toThrow(
                'books_isbn_check'
            )
            await expect(
                pool.query(`INSERT INTO books (isbn, title, themes) VALUES ('9780321146533', 'a', ARRAY['COOKING'])`)
            ).rejects.toThrow('books_themes_check')
            await expect(pool.query(`INSERT INTO books (isbn) VALUES ('9780321146533')`)).rejects.toThrow('title')
        } finally {
            await pool.end()
        }
    }, 60_000)

    it('should keep one cover of 1 MiB at most per book, of an accepted type, deleted with its book', async () => {
        await runMigrations(container.getConnectionUri())
        const pool = new Pool({ connectionString: container.getConnectionUri() })
        try {
            const {
                rows: [{ id }]
            } = await pool.query(`INSERT INTO books (isbn, title) VALUES ('9781680502398', 'Release It!') RETURNING id`)
            await pool.query(`INSERT INTO book_covers (book_id, content_type, bytes) VALUES ($1, 'image/jpeg', $2)`, [
                id,
                Buffer.alloc(1024 * 1024)
            ])

            await expect(
                pool.query(`INSERT INTO book_covers (book_id, content_type, bytes) VALUES ($1, 'image/png', $2)`, [
                    id,
                    Buffer.from([1])
                ])
            ).rejects.toThrow('book_covers_pkey')
            const {
                rows: [{ id: other }]
            } = await pool.query(`INSERT INTO books (isbn, title) VALUES ('9780804429573', 'b') RETURNING id`)
            await expect(
                pool.query(`INSERT INTO book_covers (book_id, content_type, bytes) VALUES ($1, 'image/svg+xml', $2)`, [
                    other,
                    Buffer.from([1])
                ])
            ).rejects.toThrow('book_covers_content_type_check')
            await expect(
                pool.query(`INSERT INTO book_covers (book_id, content_type, bytes) VALUES ($1, 'image/png', $2)`, [
                    other,
                    Buffer.alloc(1024 * 1024 + 1)
                ])
            ).rejects.toThrow('book_covers_size_check')

            await pool.query('DELETE FROM books WHERE id = $1', [id])
            const { rows } = await pool.query('SELECT book_id FROM book_covers WHERE book_id = $1', [id])
            expect(rows).toEqual([])
        } finally {
            await pool.end()
        }
    }, 60_000)

    it('should widen the text of the existing quotes to 2000 characters', async () => {
        const admin = new Pool({ connectionString: container.getConnectionUri() })
        await admin.query('CREATE DATABASE before_longer_quotes')
        await admin.end()
        const databaseUrl = container.getConnectionUri().replace(/\/[^/]+$/, '/before_longer_quotes')
        const pool = new Pool({ connectionString: databaseUrl })
        try {
            await pool.query(
                `CREATE TABLE quotes (id SERIAL PRIMARY KEY, text VARCHAR(1000) NOT NULL, author VARCHAR(200) NOT NULL, source VARCHAR(500), year SMALLINT, created_at TIMESTAMP WITH TIME ZONE NOT NULL)`
            )
            await pool.query(
                `INSERT INTO quotes (text, author, created_at) VALUES ('Talk is cheap', 'Linus Torvalds', now())`
            )

            await runMigrations(databaseUrl)
            await runMigrations(databaseUrl)

            await pool.query(`INSERT INTO quotes (text, author, created_at) VALUES ($1, 'John Dewey', now())`, [
                'a'.repeat(2000)
            ])
            await expect(
                pool.query(`INSERT INTO quotes (text, author, created_at) VALUES ($1, 'John Dewey', now())`, [
                    'a'.repeat(2001)
                ])
            ).rejects.toThrow('value too long')
            const { rows } = await pool.query('SELECT author, length(text) AS length FROM quotes ORDER BY id')
            expect(rows).toEqual([
                { author: 'Linus Torvalds', length: 13 },
                { author: 'John Dewey', length: 2000 }
            ])
        } finally {
            await pool.end()
        }
    }, 60_000)
})
