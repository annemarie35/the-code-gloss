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
                expect.arrayContaining(['feed_subscriptions', 'gloses', 'people', 'quotes'])
            )
        } finally {
            await pool.end()
        }
    }, 60_000)

    it('should create the quotes with an optional source and year, and refuse a quote without text, author or creation date, or a year below 1', async () => {
        const migrated = await runMigrate(container.getConnectionUri())
        expect(migrated.code, migrated.output).toBe(0)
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

            const first = await runMigrate(databaseUrl)
            const second = await runMigrate(databaseUrl)

            expect(first.code, first.output).toBe(0)
            expect(second.code, second.output).toBe(0)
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

            const first = await runMigrate(databaseUrl)
            const second = await runMigrate(databaseUrl)

            expect(first.code, first.output).toBe(0)
            expect(second.code, second.output).toBe(0)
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

    it('should exit with an error when the database cannot be reached', async () => {
        const { code, output } = await runMigrate('postgres://127.0.0.1:1/none')

        expect(code).toBe(1)
        expect(output).toContain('migrations failed')
    }, 30_000)
})
