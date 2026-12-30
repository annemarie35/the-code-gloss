// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { pgQuoteRepository } from '@/src/infrastructure/postgres/pg-quote-repository'
import { QuoteRepository } from '@/src/core/ports/quote-repository'
import { createQuote, NewQuote } from '@/src/core/domain/quote/NewQuote'
import { THEMES } from '@/src/core/domain/theme/Theme'

const { Pool } = pkg

describe('pgQuoteRepository', () => {
    let container: StartedPostgreSqlContainer
    let pool: InstanceType<typeof Pool>
    let repository: QuoteRepository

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
        repository = pgQuoteRepository((sql, values) => pool.query(sql, values))
    }, 60_000)

    beforeEach(async () => {
        await pool.query('TRUNCATE quotes RESTART IDENTITY')
    })

    afterAll(async () => {
        await pool?.end()
        await container?.stop()
    })

    const ritchie: NewQuote = {
        text: "Le seul moyen d'apprendre un nouveau langage de programmation est d'écrire des programmes avec.",
        author: 'Dennis Ritchie, créateur du langage C',
        source: 'The C Programming Language',
        year: 1978,
        tags: 'C, Langage',
        themes: ['COMPUTER_SCIENCE', 'CRAFT'],
        createdAt: new Date('2026-12-22T10:00:00.000Z')
    }

    const authors = async () => (await repository.findAll()).map(({ author }) => author)

    it('should return an empty list when the table is empty', async () => {
        expect(await repository.findAll()).toEqual([])
    })

    describe('save', () => {
        it('should return the saved quote with its id, and read it again with the creation date as a Date', async () => {
            const saved = await repository.save(ritchie)

            expect(saved).toStrictEqual({ id: 1, ...ritchie })
            expect(await repository.findAll()).toStrictEqual([saved])
        })

        it('should keep the source, the year and the tags null, and the themes empty', async () => {
            const textAndAuthor = { ...ritchie, source: null, year: null, tags: null, themes: [] }

            await repository.save(textAndAuthor)

            expect(await repository.findAll()).toStrictEqual([{ id: 1, ...textAndAuthor }])
        })

        it('should store the longest quote that the domain accepts', async () => {
            const longest = createQuote(
                {
                    text: '😀'.repeat(2000),
                    author: '😀'.repeat(200),
                    source: '😀'.repeat(500),
                    year: 2026,
                    tags: '😀'.repeat(200),
                    themes: [...THEMES]
                },
                ritchie.createdAt
            )
            if (!longest.ok) expect.fail(longest.error.message)

            expect(await repository.save(longest.value)).toStrictEqual({ id: 1, ...longest.value })
        })
    })

    it('should read the last created quotes first', async () => {
        await repository.save({ ...ritchie, author: 'Torvalds', createdAt: new Date('2026-10-05T12:00:00.000Z') })
        await repository.save({ ...ritchie, author: 'Ritchie', createdAt: new Date('2026-12-22T12:00:00.000Z') })
        await repository.save({ ...ritchie, author: 'Dijkstra', createdAt: new Date('2026-09-15T12:00:00.000Z') })

        expect(await authors()).toEqual(['Ritchie', 'Torvalds', 'Dijkstra'])
    })

    it('should read the last inserted first among quotes created at the same time', async () => {
        for (const author of ['Ritchie', 'Torvalds', 'Dijkstra']) await repository.save({ ...ritchie, author })

        expect(await authors()).toEqual(['Dijkstra', 'Torvalds', 'Ritchie'])
    })

    it('should delete the quote with this id, and no other', async () => {
        await repository.save({ ...ritchie, author: 'Ritchie' })
        await repository.save({ ...ritchie, author: 'Torvalds' })

        await repository.delete(1)

        expect(await authors()).toEqual(['Torvalds'])
    })

    it('should change nothing when no quote has the id to delete', async () => {
        await repository.save(ritchie)

        await repository.delete(2)

        expect(await repository.findAll()).toHaveLength(1)
    })
})
