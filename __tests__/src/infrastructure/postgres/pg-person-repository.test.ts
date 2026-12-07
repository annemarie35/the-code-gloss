// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { pgPersonRepository } from '@/src/infrastructure/postgres/pg-person-repository'
import { INSERT_PERSON } from '@/infra/database/sql_queries'
import { PersonRepository } from '@/src/core/ports/person-repository'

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
                createdAt: new Date('2026-11-24T10:00:00.000Z')
            }
        ])
    })

    it('should keep the missing fields null, except the first name, which is empty', async () => {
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
                createdAt: null
            }
        ])
    })

    it('should read the people in id order, even after one of them was updated', async () => {
        await pool.query("INSERT INTO people (first_name) VALUES ('Ada'), ('Grace'), ('Plato')")
        await pool.query("UPDATE people SET tags = 'Pioneer' WHERE first_name = 'Ada'")

        const people = await repository.findAll()

        expect(people.map(({ firstName }) => firstName)).toEqual(['Ada', 'Grace', 'Plato'])
    })

    it('should return an empty list when the table is empty', async () => {
        expect(await repository.findAll()).toEqual([])
    })
})
