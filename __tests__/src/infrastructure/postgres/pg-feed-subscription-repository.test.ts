// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { pgFeedSubscriptionRepository } from '@/src/infrastructure/postgres/pg-feed-subscription-repository'
import { FeedSubscriptionRepository } from '@/src/core/ports/feed-subscription-repository'
import { feedAlreadySubscribed } from '@/src/core/domain/feed/feed-errors'
import { err, ok } from '@/src/core/shared/result'

const { Pool } = pkg

describe('pgFeedSubscriptionRepository', () => {
    let container: StartedPostgreSqlContainer
    let pool: InstanceType<typeof Pool>
    let repository: FeedSubscriptionRepository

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
        repository = pgFeedSubscriptionRepository((sql, values) => pool.query(sql, values))
    }, 60_000)

    beforeEach(async () => {
        await pool.query('TRUNCATE feed_subscriptions RESTART IDENTITY')
    })

    afterAll(async () => {
        await pool?.end()
        await container?.stop()
    })

    const first = { url: 'https://a.example.com/feed.xml', createdAt: new Date('2026-11-24T10:00:00.000Z') }
    const second = { url: 'https://b.example.com/atom.xml', createdAt: new Date('2026-11-25T10:00:00.000Z') }

    it('should save a subscription and return it with its id', async () => {
        expect(await repository.save(first)).toEqual(ok({ id: 1, ...first }))
    })

    it('should refuse to save an url already saved, as an error value', async () => {
        await repository.save(first)

        expect(await repository.save({ ...first, createdAt: second.createdAt })).toEqual(
            err(feedAlreadySubscribed(first.url))
        )
        expect(await repository.findAll()).toEqual([{ id: 1, ...first }])
    })

    it('should let only one of two concurrent saves of the same url through', async () => {
        const results = await Promise.all([repository.save(first), repository.save(first)])

        expect(results.filter((result) => result.ok)).toHaveLength(1)
        expect(results.filter((result) => !result.ok)).toEqual([err(feedAlreadySubscribed(first.url))])
        expect(await repository.findAll()).toEqual([expect.objectContaining(first)])
    })

    it('should throw a sql error other than a unique violation', async () => {
        const withoutTable = pgFeedSubscriptionRepository((sql, values) => pool.query(sql, values), 'missing_schema')

        await expect(withoutTable.save(first)).rejects.toMatchObject({ code: '42P01' })
    })

    it('should let other database errors through', async () => {
        const failing = pgFeedSubscriptionRepository(async () => {
            throw Object.assign(new Error('connection refused'), { code: 'ECONNREFUSED' })
        })

        await expect(failing.save(first)).rejects.toThrow('connection refused')
    })

    it.each([null, 'boom'])('should let a thrown value that is not an object (%s) through as is', async (thrown) => {
        const throwing = pgFeedSubscriptionRepository(async () => {
            throw thrown
        })

        await expect(throwing.save(first)).rejects.toBe(thrown)
    })

    it('should find all subscriptions as entities, oldest first', async () => {
        await repository.save(second)
        await repository.save(first)

        expect(await repository.findAll()).toEqual([
            { id: 2, ...first },
            { id: 1, ...second }
        ])
    })

    it('should return an empty list when there is no subscription', async () => {
        expect(await repository.findAll()).toEqual([])
    })

    it('should find a subscription by url', async () => {
        await repository.save(first)

        expect(await repository.findByUrl(first.url)).toEqual({ id: 1, ...first })
    })

    it('should return null when no subscription has this url', async () => {
        expect(await repository.findByUrl('https://unknown.example.com/feed.xml')).toBeNull()
    })

    it('should find a subscription by id', async () => {
        await repository.save(first)
        await repository.save(second)

        expect(await repository.findById(2)).toEqual({ id: 2, ...second })
    })

    it('should return null when no subscription has this id', async () => {
        expect(await repository.findById(99)).toBeNull()
    })

    it('should delete a subscription by id', async () => {
        await repository.save(first)
        await repository.save(second)

        await repository.delete(1)

        expect(await repository.findAll()).toEqual([{ id: 2, ...second }])
    })

    it('should do nothing when deleting an unknown id', async () => {
        await repository.save(first)

        await expect(repository.delete(99)).resolves.toBeUndefined()
        expect(await repository.findAll()).toEqual([{ id: 1, ...first }])
    })
})
