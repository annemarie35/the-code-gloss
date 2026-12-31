// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { pgFoodRepository } from '@/src/infrastructure/postgres/pg-food-repository'
import { FoodItemRevision, FoodRepository } from '@/src/core/ports/food-repository'
import { NewFoodItem } from '@/src/core/domain/food/NewFoodItem'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'

const { Pool } = pkg

describe('pgFoodRepository', () => {
    let container: StartedPostgreSqlContainer
    let pool: InstanceType<typeof Pool>
    let repository: FoodRepository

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
        repository = pgFoodRepository((sql, values) => pool.query(sql, values))
    }, 60_000)

    beforeEach(async () => {
        await pool.query('TRUNCATE food, food_thumbnails RESTART IDENTITY')
    })

    afterAll(async () => {
        await pool?.end()
        await container?.stop()
    })

    const CREATED = new Date('2026-12-28T10:00:00.000Z')
    const UPDATED = new Date('2026-12-30T10:00:00.000Z')
    const tdd: NewFoodItem = {
        title: 'Is TDD dead?',
        url: 'https://martinfowler.com/articles/is-tdd-dead/',
        description: 'Une série de conversations sur la place du TDD.',
        author: 'Martin Fowler',
        mediaType: 'VIDEO',
        tags: 'TDD, Conversation',
        themes: ['TEST', 'CRAFT'],
        createdAt: CREATED,
        updatedAt: CREATED
    }
    const minimal: NewFoodItem = {
        title: 'Out of the Tar Pit',
        url: 'https://curtclifton.net/papers/MoseleyMarks06a.pdf',
        description: null,
        author: null,
        mediaType: 'ARTICLE',
        tags: null,
        themes: [],
        createdAt: UPDATED,
        updatedAt: UPDATED
    }
    const png: Thumbnail = { contentType: 'image/png', bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 1, 2]) }
    const gif: Thumbnail = { contentType: 'image/gif', bytes: new Uint8Array([0x47, 0x49, 0x46, 9]) }
    const revision: FoodItemRevision = {
        title: 'TDD is dead. Long live testing.',
        url: 'https://dhh.dk/2014/tdd-is-dead-long-live-testing.html',
        description: null,
        author: 'David Heinemeier Hansson',
        mediaType: 'ARTICLE',
        tags: 'TDD',
        themes: ['TEST'],
        updatedAt: UPDATED
    }

    it('should return an empty list when the table is empty', async () => {
        expect(await repository.findAll()).toEqual([])
    })

    describe('save', () => {
        it('should return the saved item with its id and dates, without a thumbnail', async () => {
            expect(await repository.save(tdd, null)).toEqual({ ...tdd, id: 1, hasThumbnail: false })
            expect(await repository.findThumbnail(1)).toBeNull()
        })

        it('should save the thumbnail with its item', async () => {
            expect(await repository.save(tdd, png)).toEqual({ ...tdd, id: 1, hasThumbnail: true })
            expect(await repository.findThumbnail(1)).toEqual(png)
        })

        it('should keep the empty fields empty', async () => {
            expect(await repository.save(minimal, null)).toEqual({ ...minimal, id: 1, hasThumbnail: false })
        })

        it('should save nothing when the thumbnail is refused by the database', async () => {
            const tooBig: Thumbnail = { contentType: 'image/png', bytes: new Uint8Array(1024 * 1024 + 1) }

            await expect(repository.save(tdd, tooBig)).rejects.toThrow('food_thumbnails_size_check')
            expect(await repository.findAll()).toEqual([])
        })
    })

    describe('findAll and findById', () => {
        it('should list the newest first, telling which have a thumbnail', async () => {
            await repository.save(tdd, png)
            await repository.save(minimal, null)

            expect(await repository.findAll()).toEqual([
                { ...minimal, id: 2, hasThumbnail: false },
                { ...tdd, id: 1, hasThumbnail: true }
            ])
        })

        it('should find an item by its id, or give null', async () => {
            await repository.save(tdd, png)

            expect(await repository.findById(1)).toEqual({ ...tdd, id: 1, hasThumbnail: true })
            expect(await repository.findById(2)).toBeNull()
        })
    })

    describe('update', () => {
        it('should revise the fields, keep the creation date and the thumbnail', async () => {
            await repository.save(tdd, png)

            const expected = { ...revision, id: 1, createdAt: CREATED, hasThumbnail: true }
            expect(await repository.update(1, revision, { kind: 'keep' })).toEqual(expected)
            expect(await repository.findById(1)).toEqual(expected)
            expect(await repository.findThumbnail(1)).toEqual(png)
        })

        it('should keep the absence of a thumbnail', async () => {
            await repository.save(tdd, null)

            expect((await repository.update(1, revision, { kind: 'keep' }))?.hasThumbnail).toBe(false)
        })

        it('should remove the thumbnail', async () => {
            await repository.save(tdd, png)

            expect((await repository.update(1, revision, { kind: 'remove' }))?.hasThumbnail).toBe(false)
            expect(await repository.findThumbnail(1)).toBeNull()
            expect((await repository.findById(1))?.hasThumbnail).toBe(false)
        })

        it('should replace the thumbnail, or add one', async () => {
            await repository.save(tdd, png)
            await repository.save(minimal, null)

            expect((await repository.update(1, revision, { kind: 'replace', thumbnail: gif }))?.hasThumbnail).toBe(true)
            expect((await repository.update(2, revision, { kind: 'replace', thumbnail: gif }))?.hasThumbnail).toBe(true)
            expect(await repository.findThumbnail(1)).toEqual(gif)
            expect(await repository.findThumbnail(2)).toEqual(gif)
        })

        it('should give null for an unknown id and store no thumbnail for it', async () => {
            expect(await repository.update(9, revision, { kind: 'replace', thumbnail: gif })).toBeNull()
            expect(await repository.findThumbnail(9)).toBeNull()
        })

        it('should change nothing when the new thumbnail is refused by the database', async () => {
            await repository.save(tdd, png)
            const svg = { contentType: 'image/svg+xml', bytes: new Uint8Array([1]) } as unknown as Thumbnail

            await expect(repository.update(1, revision, { kind: 'replace', thumbnail: svg })).rejects.toThrow(
                'food_thumbnails_content_type_check'
            )
            expect(await repository.findById(1)).toEqual({ ...tdd, id: 1, hasThumbnail: true })
        })
    })

    describe('delete', () => {
        it('should delete the item and its thumbnail, and ignore an unknown id', async () => {
            await repository.save(tdd, png)
            await repository.save(minimal, null)

            await repository.delete(1)
            await repository.delete(9)

            expect(await repository.findAll()).toEqual([{ ...minimal, id: 2, hasThumbnail: false }])
            expect(await repository.findThumbnail(1)).toBeNull()
        })
    })
})
