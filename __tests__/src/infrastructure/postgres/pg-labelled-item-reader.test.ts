// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { pgLabelledItemReader } from '@/src/infrastructure/postgres/pg-labelled-item-reader'
import { LabelledItemReader } from '@/src/core/ports/labelled-item-reader'

const { Pool } = pkg

describe('pgLabelledItemReader', () => {
    let container: StartedPostgreSqlContainer
    let pool: InstanceType<typeof Pool>
    let reader: LabelledItemReader

    beforeAll(async () => {
        container = await new PostgreSqlContainer('postgres:16-alpine').start()
        pool = new Pool({
            host: container.getHost(),
            port: container.getPort(),
            database: container.getDatabase(),
            user: container.getUsername(),
            password: container.getPassword()
        })
        await pool.query(readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8'))
        reader = pgLabelledItemReader((sql, values) => pool.query(sql, values))
    }, 60_000)

    beforeEach(async () => {
        await pool.query('TRUNCATE gloses, people, quotes RESTART IDENTITY')
    })

    afterAll(async () => {
        await pool?.end()
        await container?.stop()
    })

    it('should return an empty list when the tables are empty', async () => {
        expect(await reader.findAll()).toEqual([])
    })

    it('should read the tags and the themes of the gloses, the people and the quotes', async () => {
        await pool.query(
            `INSERT INTO gloses (title, description, tags, themes) VALUES ('TDD', 'Test first', 'Testing, Craft', '{CRAFT,TEST}')`
        )
        await pool.query(
            `INSERT INTO people (first_name, tags, themes) VALUES ('Kent', 'Testing', ARRAY['TEST', 'CRAFT'])`
        )
        await pool.query(
            `INSERT INTO quotes (text, author, tags, themes, created_at) VALUES ('Talk is cheap', 'Linus Torvalds', 'Code', '{CRAFT}', now())`
        )

        expect(await reader.findAll()).toEqual(
            expect.arrayContaining([
                { kind: 'glose', tags: 'Testing, Craft', themes: ['CRAFT', 'TEST'] },
                { kind: 'person', tags: 'Testing', themes: ['TEST', 'CRAFT'] },
                { kind: 'quote', tags: 'Code', themes: ['CRAFT'] }
            ])
        )
        expect(await reader.findAll()).toHaveLength(3)
    })

    it('should read missing tags as null and missing themes as an empty list', async () => {
        await pool.query(
            `INSERT INTO gloses (title, description, tags, themes) VALUES ('TDD', 'Test first', NULL, NULL)`
        )
        await pool.query(`INSERT INTO people (first_name) VALUES ('Kent')`)
        await pool.query(
            `INSERT INTO quotes (text, author, created_at) VALUES ('Talk is cheap', 'Linus Torvalds', now())`
        )

        expect(await reader.findAll()).toEqual(
            expect.arrayContaining([
                { kind: 'glose', tags: null, themes: [] },
                { kind: 'person', tags: null, themes: [] },
                { kind: 'quote', tags: null, themes: [] }
            ])
        )
    })
})
