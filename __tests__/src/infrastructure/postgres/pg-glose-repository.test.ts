// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { pgGloseRepository } from '@/src/infrastructure/postgres/pg-glose-repository'
import { GloseRepository } from '@/src/core/ports/glose-repository'
import { NewGlose } from '@/src/core/domain/glose/NewGlose'

const { Pool } = pkg

describe('pgGloseRepository', () => {
    let container: StartedPostgreSqlContainer
    let pool: InstanceType<typeof Pool>
    let repository: GloseRepository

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
        repository = pgGloseRepository((sql, values) => pool.query(sql, values))
    }, 60_000)

    beforeEach(async () => {
        await pool.query('TRUNCATE gloses RESTART IDENTITY')
    })

    afterAll(async () => {
        await pool?.end()
        await container?.stop()
    })

    const insert = (row: {
        title?: string | null
        description?: string | null
        tags?: string | null
        created_at?: string | null
        themes?: string[] | null
        introduction_year?: number | null
    }) =>
        pool.query(
            'INSERT INTO gloses (title, description, tags, created_at, themes, introduction_year) VALUES ($1, $2, $3, $4, $5, $6)',
            [
                row.title ?? null,
                row.description ?? null,
                row.tags ?? null,
                row.created_at ?? null,
                row.themes === undefined ? '{}' : row.themes,
                row.introduction_year ?? null
            ]
        )

    it('should read every glose in id order, with its creation date as an ISO string', async () => {
        await insert({
            title: 'TDD',
            description: 'Write a failing test first.',
            tags: 'tests',
            created_at: '2026-11-24T10:00:00.000Z',
            themes: ['CRAFT', 'TEST'],
            introduction_year: 2002
        })
        await insert({
            title: 'Mechanical sympathy',
            description: 'Work with the hardware.',
            tags: 'performance',
            created_at: '2026-11-25T10:00:00.000Z',
            themes: ['SOFTWARE_ENGINEERING']
        })

        expect(await repository.findAll()).toEqual([
            {
                id: 1,
                title: 'TDD',
                description: 'Write a failing test first.',
                tags: 'tests',
                created_at: '2026-11-24T10:00:00.000Z',
                themes: ['CRAFT', 'TEST'],
                introduction_year: 2002
            },
            {
                id: 2,
                title: 'Mechanical sympathy',
                description: 'Work with the hardware.',
                tags: 'performance',
                created_at: '2026-11-25T10:00:00.000Z',
                themes: ['SOFTWARE_ENGINEERING'],
                introduction_year: null
            }
        ])
    })

    it('should turn null columns into empty values', async () => {
        await insert({ themes: null })

        expect(await repository.findAll()).toEqual([
            { id: 1, title: '', description: '', tags: '', created_at: '', themes: [], introduction_year: null }
        ])
    })

    it('should drop themes unknown to the domain', async () => {
        // gloses_themes_check forbids them in the table: this covers the domain list drifting from the constraint
        const drifted = pgGloseRepository(async () => ({
            rows: [{ id: 1, title: 'Old glose', themes: ['CRAFT', 'RETIRED_THEME'] }],
            command: 'SELECT',
            rowCount: 1,
            oid: 0,
            fields: []
        }))

        expect((await drifted.findAll())[0].themes).toEqual(['CRAFT'])
    })

    it('should return an empty list when there is no glose', async () => {
        expect(await repository.findAll()).toEqual([])
    })

    describe('findById', () => {
        it('should read the glose with this id', async () => {
            await insert({ title: 'TDD', created_at: '2026-11-24T10:00:00.000Z', themes: ['CRAFT'] })
            await insert({
                title: 'Mechanical sympathy',
                description: 'Work with the hardware.',
                tags: 'performance',
                created_at: '2026-11-25T10:00:00.000Z',
                themes: ['SOFTWARE_ENGINEERING'],
                introduction_year: 2011
            })

            expect(await repository.findById(2)).toEqual({
                id: 2,
                title: 'Mechanical sympathy',
                description: 'Work with the hardware.',
                tags: 'performance',
                created_at: '2026-11-25T10:00:00.000Z',
                themes: ['SOFTWARE_ENGINEERING'],
                introduction_year: 2011
            })
        })

        it('should turn the null columns of the glose into empty values', async () => {
            await insert({ themes: null })

            expect(await repository.findById(1)).toEqual({
                id: 1,
                title: '',
                description: '',
                tags: '',
                created_at: '',
                themes: [],
                introduction_year: null
            })
        })

        it('should return null when no glose has this id', async () => {
            await insert({ title: 'TDD' })

            expect(await repository.findById(2)).toBeNull()
        })
    })

    describe('save', () => {
        const newGlose: NewGlose = {
            title: 'TDD',
            description: 'Write a failing test first.',
            tags: 'tests',
            themes: ['CRAFT', 'TEST'],
            introductionYear: null,
            createdAt: new Date('2026-12-03T10:00:00.000Z')
        }

        it('should save a glose and return it with its id', async () => {
            expect(await repository.save(newGlose)).toEqual({
                id: 1,
                title: 'TDD',
                description: 'Write a failing test first.',
                tags: 'tests',
                created_at: '2026-12-03T10:00:00.000Z',
                themes: ['CRAFT', 'TEST'],
                introduction_year: null
            })
        })

        it('should save the year the concept was introduced', async () => {
            expect(await repository.save({ ...newGlose, introductionYear: 2002 })).toEqual(
                expect.objectContaining({ introduction_year: 2002 })
            )
        })

        it('should return the glose that findAll reads back', async () => {
            const saved = await repository.save(newGlose)

            expect(await repository.findAll()).toEqual([saved])
        })

        it('should give each saved glose its own id', async () => {
            const first = await repository.save(newGlose)
            const second = await repository.save({ ...newGlose, title: 'BDD', themes: [] })

            expect([first.id, second.id]).toEqual([1, 2])
            expect(second.themes).toEqual([])
        })
    })
})
