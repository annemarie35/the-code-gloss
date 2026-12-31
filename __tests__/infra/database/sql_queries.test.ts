// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import INSERT_GLOSE, {
    DELETE_FEED_SUBSCRIPTION,
    DELETE_FOOD,
    INSERT_FEED_SUBSCRIPTION,
    INSERT_FOOD,
    INSERT_PERSON,
    SEED_FEED_SUBSCRIPTION,
    SEED_FOOD,
    SELECT_ALL_FEED_SUBSCRIPTIONS,
    SELECT_ALL_FOOD,
    SELECT_ALL_PEOPLE,
    SELECT_FEED_SUBSCRIPTION_BY_ID,
    SELECT_FEED_SUBSCRIPTION_BY_URL,
    SELECT_FOOD_BY_ID,
    SELECT_FOOD_THUMBNAIL,
    UPDATE_FOOD
} from '@/infra/database/sql_queries'

const { Pool } = pkg

describe('Sql Queries', () => {
    let container: StartedPostgreSqlContainer
    let pool: InstanceType<typeof Pool>

    beforeAll(async () => {
        container = await new PostgreSqlContainer('postgres:16-alpine').start()
        pool = new Pool({
            host: container.getHost(),
            port: container.getPort(),
            database: container.getDatabase(),
            user: container.getUsername(),
            password: container.getPassword()
        })

        const sql = readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8')
        await pool.query(sql)
    }, 60_000)

    afterAll(async () => {
        await pool?.end()
        await container?.stop()
    })

    describe('Person', () => {
        it('should insert a person', async () => {
            const result = await pool.query(INSERT_PERSON('public'), [
                'Ada',
                'Lovelace',
                'ada_codes',
                'https://ada.dev',
                'https://linkedin.com/in/ada',
                'First programmer',
                1815,
                'pioneer, math',
                ['COMPUTER_SCIENCE'],
                new Date().toISOString()
            ])

            expect(result.rowCount).toBe(1)
            expect(result.rows[0].themes).toEqual(['COMPUTER_SCIENCE'])
        })

        it('should select all people', async () => {
            const result = await pool.query(SELECT_ALL_PEOPLE('public'))

            expect(result.rows.length).toBeGreaterThanOrEqual(1)
        })
    })

    describe('Glose', () => {
        it('should insert a glose with its themes and its introduction year', async () => {
            const result = await pool.query(INSERT_GLOSE('public'), [
                'The fundamental idea of Event Sourcing is that...',
                'Event sourcing',
                'DDD, code',
                new Date().toISOString(),
                ['DDD', 'CRAFT'],
                2005
            ])

            expect(result.rows).toEqual([
                expect.objectContaining({ title: 'Event sourcing', themes: ['DDD', 'CRAFT'], introduction_year: 2005 })
            ])
        })
    })

    describe('Feed subscription', () => {
        const url = 'https://blog.example.com/feed.xml'

        it('should insert a feed subscription and return it', async () => {
            const createdAt = '2026-11-25T10:00:00.000Z'

            const result = await pool.query(INSERT_FEED_SUBSCRIPTION('public'), [url, createdAt])

            expect(result.rows).toEqual([{ id: expect.any(Number), url, created_at: new Date(createdAt) }])
        })

        it('should refuse a second subscription with the same url', async () => {
            await expect(
                pool.query(INSERT_FEED_SUBSCRIPTION('public'), [url, new Date().toISOString()])
            ).rejects.toThrow(/duplicate key/)
        })

        it('should seed a subscription only once, so the seed can run again', async () => {
            const seeded = 'https://seed.example.com/feed.xml'

            await pool.query(SEED_FEED_SUBSCRIPTION('public'), [seeded, new Date().toISOString()])
            const again = await pool.query(SEED_FEED_SUBSCRIPTION('public'), [seeded, new Date().toISOString()])

            expect(again.rowCount).toBe(0)
            const { rows } = await pool.query(SELECT_FEED_SUBSCRIPTION_BY_URL('public'), [seeded])
            expect(rows).toHaveLength(1)
            await pool.query(DELETE_FEED_SUBSCRIPTION('public'), [rows[0].id])
        })

        it('should refuse a subscription without url', async () => {
            await expect(
                pool.query(INSERT_FEED_SUBSCRIPTION('public'), [null, new Date().toISOString()])
            ).rejects.toThrow(/null value/)
        })

        it('should select a feed subscription by url', async () => {
            const result = await pool.query(SELECT_FEED_SUBSCRIPTION_BY_URL('public'), [url])

            expect(result.rows).toHaveLength(1)
            expect(result.rows[0].url).toBe(url)
        })

        it('should select a feed subscription by id', async () => {
            const { rows } = await pool.query(SELECT_FEED_SUBSCRIPTION_BY_URL('public'), [url])

            const result = await pool.query(SELECT_FEED_SUBSCRIPTION_BY_ID('public'), [rows[0].id])

            expect(result.rows).toEqual([rows[0]])
        })

        it('should select all feed subscriptions ordered by creation', async () => {
            const otherUrl = 'https://other.example.com/atom.xml'
            await pool.query(INSERT_FEED_SUBSCRIPTION('public'), [otherUrl, '2026-11-26T10:00:00.000Z'])

            const result = await pool.query(SELECT_ALL_FEED_SUBSCRIPTIONS('public'))

            expect(result.rows.map((row) => row.url)).toEqual([url, otherUrl])
        })

        it('should delete a feed subscription by id', async () => {
            const { rows } = await pool.query(SELECT_FEED_SUBSCRIPTION_BY_URL('public'), [url])

            const result = await pool.query(DELETE_FEED_SUBSCRIPTION('public'), [rows[0].id])

            expect(result.rowCount).toBe(1)
            const remaining = await pool.query(SELECT_FEED_SUBSCRIPTION_BY_URL('public'), [url])
            expect(remaining.rows).toHaveLength(0)
        })
    })
    describe('Food', () => {
        const CREATED_AT = '2026-12-30T10:00:00.000Z'
        const UPDATED_AT = '2026-12-31T10:00:00.000Z'
        const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
        const GIF = Buffer.from('GIF89a')
        const FIELDS = [
            'Out of the Tar Pit',
            'https://curtclifton.net/papers/MoseleyMarks06a.pdf',
            'Essay on the sources of complexity in software',
            'Ben Moseley and Peter Marks',
            'ARTICLE',
            'Complexity',
            ['DESIGN']
        ]
        const UPDATED_FIELDS = [
            'Is TDD dead?',
            'https://martinfowler.com/articles/is-tdd-dead/',
            null,
            'Martin Fowler',
            'VIDEO',
            null,
            ['TEST']
        ]

        const insertFood = async (
            thumbnail: { contentType: string; bytes: Buffer } | null = null,
            createdAt = CREATED_AT
        ) => {
            const { rows } = await pool.query(INSERT_FOOD('public'), [
                ...FIELDS,
                createdAt,
                createdAt,
                thumbnail?.contentType ?? null,
                thumbnail?.bytes ?? null
            ])
            return rows[0]
        }

        const updateFood = async (
            id: number,
            thumbnailAction: 'keep' | 'remove' | 'replace',
            thumbnail: { contentType: string; bytes: Buffer } | null = null
        ) => {
            const { rows } = await pool.query(UPDATE_FOOD('public'), [
                id,
                ...UPDATED_FIELDS,
                UPDATED_AT,
                thumbnailAction,
                thumbnail?.contentType ?? null,
                thumbnail?.bytes ?? null
            ])
            return rows
        }

        const thumbnailOf = async (id: number) => (await pool.query(SELECT_FOOD_THUMBNAIL('public'), [id])).rows

        beforeEach(async () => {
            await pool.query('DELETE FROM public.food')
        })

        it('should insert a link without thumbnail and return it with its columns', async () => {
            const item = await insertFood()

            expect(item).toEqual({
                id: expect.any(Number),
                title: 'Out of the Tar Pit',
                url: 'https://curtclifton.net/papers/MoseleyMarks06a.pdf',
                description: 'Essay on the sources of complexity in software',
                author: 'Ben Moseley and Peter Marks',
                media_type: 'ARTICLE',
                tags: 'Complexity',
                themes: ['DESIGN'],
                created_at: new Date(CREATED_AT),
                updated_at: new Date(CREATED_AT),
                has_thumbnail: false
            })
            expect(await thumbnailOf(item.id)).toEqual([])
        })

        it('should insert a link and its thumbnail in one statement', async () => {
            const item = await insertFood({ contentType: 'image/png', bytes: PNG })

            expect(item.has_thumbnail).toBe(true)
            expect(await thumbnailOf(item.id)).toEqual([{ content_type: 'image/png', bytes: PNG }])
        })

        it('should insert neither the link nor its thumbnail when the thumbnail is refused', async () => {
            await expect(insertFood({ contentType: 'image/svg+xml', bytes: PNG })).rejects.toThrow(
                /food_thumbnails_content_type_check/
            )

            expect((await pool.query(SELECT_ALL_FOOD('public'))).rows).toEqual([])
        })

        it('should refuse a media type out of the list', async () => {
            await expect(
                pool.query(INSERT_FOOD('public'), [
                    ...FIELDS.slice(0, 4),
                    'BOOK',
                    ...FIELDS.slice(5),
                    CREATED_AT,
                    CREATED_AT,
                    null,
                    null
                ])
            ).rejects.toThrow(/check constraint/)
        })

        it('should select every link, the most recent first, with whether it has a thumbnail', async () => {
            const older = await insertFood({ contentType: 'image/png', bytes: PNG }, '2026-12-01T10:00:00.000Z')
            const newer = await insertFood(null, '2026-12-20T10:00:00.000Z')
            const sameDay = await insertFood(null, '2026-12-20T10:00:00.000Z')

            const { rows } = await pool.query(SELECT_ALL_FOOD('public'))

            expect(rows.map(({ id, has_thumbnail }) => ({ id, has_thumbnail }))).toEqual([
                { id: sameDay.id, has_thumbnail: false },
                { id: newer.id, has_thumbnail: false },
                { id: older.id, has_thumbnail: true }
            ])
        })

        it('should select a link by id, and nothing for an unknown id', async () => {
            const item = await insertFood({ contentType: 'image/png', bytes: PNG })

            expect((await pool.query(SELECT_FOOD_BY_ID('public'), [item.id])).rows).toEqual([item])
            expect((await pool.query(SELECT_FOOD_BY_ID('public'), [item.id + 1000])).rows).toEqual([])
        })

        it('should update the fields and keep the thumbnail', async () => {
            const item = await insertFood({ contentType: 'image/png', bytes: PNG })

            const [updated] = await updateFood(item.id, 'keep')

            expect(updated).toEqual({
                ...item,
                title: 'Is TDD dead?',
                url: 'https://martinfowler.com/articles/is-tdd-dead/',
                description: null,
                author: 'Martin Fowler',
                media_type: 'VIDEO',
                tags: null,
                themes: ['TEST'],
                updated_at: new Date(UPDATED_AT),
                has_thumbnail: true
            })
            expect(await thumbnailOf(item.id)).toEqual([{ content_type: 'image/png', bytes: PNG }])
        })

        it('should keep a link without thumbnail without one', async () => {
            const item = await insertFood()

            const [updated] = await updateFood(item.id, 'keep')

            expect(updated.has_thumbnail).toBe(false)
        })

        it('should remove the thumbnail', async () => {
            const item = await insertFood({ contentType: 'image/png', bytes: PNG })

            const [updated] = await updateFood(item.id, 'remove')

            expect(updated.has_thumbnail).toBe(false)
            expect(await thumbnailOf(item.id)).toEqual([])
        })

        it('should replace the thumbnail of a link that has one', async () => {
            const item = await insertFood({ contentType: 'image/png', bytes: PNG })

            const [updated] = await updateFood(item.id, 'replace', { contentType: 'image/gif', bytes: GIF })

            expect(updated.has_thumbnail).toBe(true)
            expect(await thumbnailOf(item.id)).toEqual([{ content_type: 'image/gif', bytes: GIF }])
        })

        it('should add a thumbnail to a link that had none', async () => {
            const item = await insertFood()

            await updateFood(item.id, 'replace', { contentType: 'image/gif', bytes: GIF })

            expect(await thumbnailOf(item.id)).toEqual([{ content_type: 'image/gif', bytes: GIF }])
        })

        it('should update nothing and store no thumbnail for an unknown id', async () => {
            const item = await insertFood()

            const rows = await updateFood(item.id + 1000, 'replace', { contentType: 'image/gif', bytes: GIF })

            expect(rows).toEqual([])
            expect(await thumbnailOf(item.id + 1000)).toEqual([])
            expect((await pool.query(SELECT_FOOD_BY_ID('public'), [item.id])).rows).toEqual([item])
        })

        it('should delete a link and its thumbnail', async () => {
            const item = await insertFood({ contentType: 'image/png', bytes: PNG })

            const result = await pool.query(DELETE_FOOD('public'), [item.id])

            expect(result.rowCount).toBe(1)
            expect((await pool.query(SELECT_FOOD_BY_ID('public'), [item.id])).rows).toEqual([])
            expect(await thumbnailOf(item.id)).toEqual([])
        })

        it('should seed a link without thumbnail, updated when it is created', async () => {
            await pool.query(SEED_FOOD('public'), [...FIELDS, CREATED_AT])

            const { rows } = await pool.query(SELECT_ALL_FOOD('public'))

            expect(rows).toEqual([
                expect.objectContaining({
                    title: 'Out of the Tar Pit',
                    created_at: new Date(CREATED_AT),
                    updated_at: new Date(CREATED_AT),
                    has_thumbnail: false
                })
            ])
        })
    })
})
