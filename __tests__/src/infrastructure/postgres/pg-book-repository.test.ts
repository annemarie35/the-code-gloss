// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { pgBookRepository } from '@/src/infrastructure/postgres/pg-book-repository'
import { BookRepository, BookRevision } from '@/src/core/ports/book-repository'
import { NewBook } from '@/src/core/domain/book/NewBook'
import { bookNotFound, duplicateIsbn } from '@/src/core/domain/book/book-errors'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { err, ok } from '@/src/core/shared/result'

const { Pool } = pkg

describe('pgBookRepository', () => {
    let container: StartedPostgreSqlContainer
    let pool: InstanceType<typeof Pool>
    let repository: BookRepository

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
        repository = pgBookRepository((sql, values) => pool.query(sql, values))
    }, 60_000)

    beforeEach(async () => {
        await pool.query('TRUNCATE books, book_covers RESTART IDENTITY')
    })

    afterAll(async () => {
        await pool?.end()
        await container?.stop()
    })

    const CREATED = new Date('2026-12-30T10:00:00.000Z')
    const UPDATED = new Date('2026-12-31T10:00:00.000Z')
    const ddd: NewBook = {
        isbn: '9780321125217',
        title: 'Domain-Driven Design',
        subtitle: 'Tackling Complexity in the Heart of Software',
        authors: 'Eric Evans',
        publisher: 'Addison-Wesley',
        publishedYear: 2003,
        pageCount: 529,
        note: 'The blue book.',
        tags: 'DDD',
        themes: ['DDD', 'DESIGN'],
        createdAt: CREATED,
        updatedAt: CREATED
    }
    const tdd: NewBook = {
        isbn: '9780321146533',
        title: 'Test-Driven Development',
        subtitle: null,
        authors: null,
        publisher: null,
        publishedYear: null,
        pageCount: null,
        note: null,
        tags: null,
        themes: [],
        createdAt: UPDATED,
        updatedAt: UPDATED
    }
    const jpeg: Thumbnail = { contentType: 'image/jpeg', bytes: new Uint8Array([0xff, 0xd8, 0xff, 1]) }
    const gif: Thumbnail = { contentType: 'image/gif', bytes: new Uint8Array([0x47, 0x49, 0x46, 9]) }
    const revision: BookRevision = {
        ...ddd,
        publishedYear: 2004,
        note: null,
        themes: ['DDD'],
        updatedAt: UPDATED
    }
    const savedId = async (book: NewBook, cover: Thumbnail | null = null) => {
        const saved = await repository.save(book, cover)
        if (!saved.ok) throw new Error(saved.error.message)
        return saved.value.id
    }

    it('should return an empty list when the table is empty', async () => {
        expect(await repository.findAll()).toEqual([])
    })

    describe('save', () => {
        it('should return the saved book with its id and dates, without a cover', async () => {
            expect(await repository.save(ddd, null)).toEqual(ok({ ...ddd, id: 1, hasCover: false }))
        })

        it('should save the cover with its book', async () => {
            expect(await repository.save(ddd, jpeg)).toEqual(ok({ ...ddd, id: 1, hasCover: true }))
            expect(await repository.findCover(1)).toEqual(jpeg)
        })

        it('should keep the empty fields empty', async () => {
            expect(await repository.save(tdd, null)).toEqual(ok({ ...tdd, id: 1, hasCover: false }))
        })

        it('should refuse a second book with the same ISBN and keep only the first', async () => {
            await savedId(ddd)

            expect(await repository.save({ ...tdd, isbn: ddd.isbn }, jpeg)).toEqual(err(duplicateIsbn(ddd.isbn)))
            expect(await repository.findAll()).toEqual([{ ...ddd, id: 1, hasCover: false }])
        })
    })

    it('should list the newest first, telling which have a cover', async () => {
        await savedId(ddd, jpeg)
        await savedId(tdd)

        expect(await repository.findAll()).toEqual([
            { ...tdd, id: 2, hasCover: false },
            { ...ddd, id: 1, hasCover: true }
        ])
    })

    it('should find a book by its id, or give null', async () => {
        await savedId(ddd)

        expect(await repository.findById(1)).toEqual({ ...ddd, id: 1, hasCover: false })
        expect(await repository.findById(99)).toBeNull()
    })

    describe('update', () => {
        it('should revise the fields, keep the creation date and the cover', async () => {
            await savedId(ddd, jpeg)

            expect(await repository.update(1, revision, { kind: 'keep' })).toEqual(
                ok({ ...revision, id: 1, createdAt: CREATED, hasCover: true })
            )
            expect(await repository.findCover(1)).toEqual(jpeg)
        })

        it('should remove the cover', async () => {
            await savedId(ddd, jpeg)

            expect(await repository.update(1, revision, { kind: 'remove' })).toEqual(
                ok({ ...revision, id: 1, createdAt: CREATED, hasCover: false })
            )
            expect(await repository.findCover(1)).toBeNull()
        })

        it('should replace the cover, or add one', async () => {
            await savedId(ddd, jpeg)
            await savedId(tdd)

            await repository.update(1, revision, { kind: 'replace', cover: gif })
            await repository.update(2, { ...tdd, updatedAt: UPDATED }, { kind: 'replace', cover: gif })

            expect(await repository.findCover(1)).toEqual(gif)
            expect(await repository.findCover(2)).toEqual(gif)
        })

        it('should say when no book has this id', async () => {
            expect(await repository.update(99, revision, { kind: 'replace', cover: gif })).toEqual(
                err(bookNotFound(99))
            )
            expect(await repository.findCover(99)).toBeNull()
        })

        it('should refuse the ISBN of another book and change nothing', async () => {
            await savedId(ddd)
            await savedId(tdd, jpeg)

            expect(
                await repository.update(2, { ...tdd, isbn: ddd.isbn, updatedAt: UPDATED }, { kind: 'remove' })
            ).toEqual(err(duplicateIsbn(ddd.isbn)))
            expect(await repository.findById(2)).toEqual({ ...tdd, id: 2, hasCover: true })
        })
    })

    it('should delete the book and its cover, and ignore an unknown id', async () => {
        await savedId(ddd, jpeg)

        await repository.delete(1)
        await repository.delete(99)

        expect(await repository.findAll()).toEqual([])
        expect(await repository.findCover(1)).toBeNull()
    })
})
