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
                expect.arrayContaining(['feed_subscriptions', 'gloses', 'people', 'quotes'])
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
