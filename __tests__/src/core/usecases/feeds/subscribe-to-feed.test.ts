import { describe, expect, it } from 'vitest'
import { subscribeToFeed } from '@/src/core/usecases/feeds/subscribe-to-feed'
import { feedAlreadySubscribed, feedInvalidUrl } from '@/src/core/domain/feed/feed-errors'
import { err, ok } from '@/src/core/shared/result'
import { inMemoryFeedSubscriptionRepository } from '@/__tests__/fakes/in-memory-feed-subscription-repository'
import { fixedClock } from '@/__tests__/fakes/fixed-clock'

describe('subscribeToFeed', () => {
    const now = new Date('2026-11-25T10:00:00.000Z')

    it('should save the subscription with the current date and return it with its id', async () => {
        const feedSubscriptionRepository = inMemoryFeedSubscriptionRepository()
        const subscribe = subscribeToFeed({ feedSubscriptionRepository, clock: fixedClock(now) })

        const subscription = { id: 1, url: 'https://blog.example.com/feed.xml', createdAt: now }

        expect(await subscribe(' https://blog.example.com/feed.xml ')).toEqual(ok(subscription))
        expect(feedSubscriptionRepository.subscriptions).toEqual([subscription])
    })

    it('should refuse an url already subscribed', async () => {
        const existing = { id: 7, url: 'https://blog.example.com/feed.xml', createdAt: now }
        const feedSubscriptionRepository = inMemoryFeedSubscriptionRepository([existing])
        const subscribe = subscribeToFeed({ feedSubscriptionRepository, clock: fixedClock(now) })

        expect(await subscribe('https://blog.example.com/feed.xml ')).toEqual(
            err(feedAlreadySubscribed('https://blog.example.com/feed.xml'))
        )
        expect(feedSubscriptionRepository.subscriptions).toEqual([existing])
    })

    it('should refuse an url subscribed in the meantime by another request', async () => {
        // TODO Calude insiste fort, vérifier si c'est pas redondant avec un test plus bas niveau
        const existing = { id: 7, url: 'https://blog.example.com/feed.xml', createdAt: now }
        const feedSubscriptionRepository = inMemoryFeedSubscriptionRepository([existing])
        // Both requests pass findByUrl: only the unique constraint, in save, sees the duplicate
        feedSubscriptionRepository.findByUrl = async () => null
        const subscribe = subscribeToFeed({ feedSubscriptionRepository, clock: fixedClock(now) })

        expect(await subscribe('https://blog.example.com/feed.xml')).toEqual(
            err(feedAlreadySubscribed('https://blog.example.com/feed.xml'))
        )
        expect(feedSubscriptionRepository.subscriptions).toEqual([existing])
    })

    it('should not save an invalid url', async () => {
        const existing = { id: 7, url: 'https://blog.example.com/feed.xml', createdAt: now }
        const feedSubscriptionRepository = inMemoryFeedSubscriptionRepository([existing])
        const subscribe = subscribeToFeed({ feedSubscriptionRepository, clock: fixedClock(now) })

        expect(await subscribe('ftp://example.com/feed.xml')).toEqual(
            err(feedInvalidUrl('Seules les URLs http et https sont acceptées'))
        )
        expect(feedSubscriptionRepository.subscriptions).toEqual([existing])
    })
})
