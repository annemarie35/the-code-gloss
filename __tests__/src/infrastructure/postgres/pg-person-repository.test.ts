// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { pgPersonRepository } from '@/src/infrastructure/postgres/pg-person-repository'
import { INSERT_PERSON } from '@/infra/database/sql_queries'
import { PersonRepository } from '@/src/core/ports/person-repository'
import { createPerson, NewPerson } from '@/src/core/domain/person/NewPerson'
import { THEMES } from '@/src/core/domain/theme/Theme'

const { Pool } = pkg

describe('pgPersonRepository', () => {
    let container: StartedPostgreSqlContainer
    let pool: InstanceType<typeof Pool>
    let repository: PersonRepository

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
        repository = pgPersonRepository((sql, values) => pool.query(sql, values))
    }, 60_000)

    beforeEach(async () => {
        await pool.query('TRUNCATE people RESTART IDENTITY')
    })

    afterAll(async () => {
        await pool?.end()
        await container?.stop()
    })

    it('should read every field of a person, with the creation date as a Date', async () => {
        await pool.query(INSERT_PERSON('public'), [
            'Ada',
            'Lovelace',
            'ada_codes',
            'https://ada.example.com/',
            'https://linkedin.example.com/in/ada',
            'Wrote the first published program.',
            1815,
            'Pioneer, Math',
            ['COMPUTER_SCIENCE', 'CRAFT'],
            '2026-11-24T10:00:00.000Z'
        ])

        expect(await repository.findAll()).toStrictEqual([
            {
                id: 1,
                firstName: 'Ada',
                lastName: 'Lovelace',
                nickname: 'ada_codes',
                blogUrl: 'https://ada.example.com/',
                linkedinUrl: 'https://linkedin.example.com/in/ada',
                biography: 'Wrote the first published program.',
                yearOfBirth: 1815,
                tags: 'Pioneer, Math',
                themes: ['COMPUTER_SCIENCE', 'CRAFT'],
                createdAt: new Date('2026-11-24T10:00:00.000Z')
            }
        ])
    })

    it('should drop themes unknown to the domain', async () => {
        const drifted = pgPersonRepository(async () => ({
            rows: [{ id: 1, first_name: 'Ada', themes: ['CRAFT', 'RETIRED_THEME'] }],
            command: 'SELECT',
            rowCount: 1,
            oid: 0,
            fields: []
        }))

        expect((await drifted.findAll())[0].themes).toEqual(['CRAFT'])
    })

    it('should keep the missing fields null, except the first name, which is empty, and the themes, which are empty', async () => {
        await pool.query('INSERT INTO people DEFAULT VALUES')

        expect(await repository.findAll()).toStrictEqual([
            {
                id: 1,
                firstName: '',
                lastName: null,
                nickname: null,
                blogUrl: null,
                linkedinUrl: null,
                biography: null,
                yearOfBirth: null,
                tags: null,
                themes: [],
                createdAt: null
            }
        ])
    })

    const firstNames = async () => (await repository.findAll()).map(({ firstName }) => firstName)

    it('should read the last created people first, and those without a date at the end', async () => {
        await pool.query(`INSERT INTO people (first_name, created_at) VALUES
            ('Undated', NULL),
            ('Grace', '2026-10-05T12:00:00.000Z'),
            ('Ada', '2026-11-24T12:00:00.000Z'),
            ('Plato', '2026-09-15T12:00:00.000Z')`)

        expect(await firstNames()).toEqual(['Ada', 'Grace', 'Plato', 'Undated'])
    })

    it('should read the last inserted first among people created at the same time, even after an update', async () => {
        await pool.query(`INSERT INTO people (first_name, created_at) VALUES
            ('Ada', '2026-11-24T12:00:00.000Z'),
            ('Grace', '2026-11-24T12:00:00.000Z'),
            ('Plato', '2026-11-24T12:00:00.000Z')`)
        await pool.query("UPDATE people SET tags = 'Pioneer' WHERE first_name = 'Grace'")

        expect(await firstNames()).toEqual(['Plato', 'Grace', 'Ada'])
    })

    it('should return an empty list when the table is empty', async () => {
        expect(await repository.findAll()).toEqual([])
    })

    it('should delete the person with this id, and nobody else', async () => {
        await pool.query("INSERT INTO people (first_name) VALUES ('Ada'), ('Grace')")

        await repository.delete(1)

        expect(await firstNames()).toEqual(['Grace'])
    })

    it('should change nothing when nobody has the id to delete', async () => {
        await pool.query("INSERT INTO people (first_name) VALUES ('Ada')")

        await repository.delete(2)

        expect(await firstNames()).toEqual(['Ada'])
    })

    describe('save', () => {
        const grace: NewPerson = {
            firstName: 'Grace',
            lastName: 'Hopper',
            nickname: 'amazing_grace',
            blogUrl: 'https://grace.example.com/',
            linkedinUrl: 'https://linkedin.example.com/in/grace',
            biography: 'Built the first compiler.',
            yearOfBirth: 1906,
            tags: 'Compiler, COBOL',
            themes: ['COMPUTER_SCIENCE', 'SOFTWARE_ENGINEERING'],
            createdAt: new Date('2026-12-08T10:00:00.000Z')
        }

        it('should return the saved person with its id, and read it again', async () => {
            const saved = await repository.save(grace)

            expect(saved).toStrictEqual({ id: 1, ...grace })
            expect(await repository.findAll()).toStrictEqual([saved])
        })

        it('should keep the optional fields null', async () => {
            const minimal = {
                ...grace,
                nickname: null,
                blogUrl: null,
                linkedinUrl: null,
                biography: null,
                yearOfBirth: null,
                themes: []
            }

            expect(await repository.save(minimal)).toStrictEqual({ id: 1, ...minimal })
        })

        it('should store the longest person that the domain accepts', async () => {
            const longest = createPerson(
                {
                    firstName: '😀'.repeat(100),
                    lastName: '😀'.repeat(100),
                    nickname: '😀'.repeat(100),
                    blogUrl: 'https://a.example/'.padEnd(500, 'a'),
                    linkedinUrl: 'https://a.example/'.padEnd(500, 'a'),
                    biography: '😀'.repeat(2000),
                    yearOfBirth: -32768,
                    tags: '😀'.repeat(200),
                    themes: THEMES
                },
                grace.createdAt
            )
            if (!longest.ok) expect.fail(longest.error.message)

            expect(await repository.save(longest.value)).toStrictEqual({ id: 1, ...longest.value })
        })
    })
})
