import { describe, expect, it } from 'vitest'
import { subscribeToFeed } from '@/src/core/usecases/feeds/subscribe-to-feed'
import { FeedAlreadySubscribedError, InvalidFeedSubscriptionError } from '@/src/core/domain/feed/feed-errors'
import {
    fixedClock,
    inMemoryFeedSubscriptionRepository
} from '@/__tests__/fakes/in-memory-feed-subscription-repository'

describe('subscribeToFeed', () => {
    const now = new Date('2026-11-25T10:00:00.000Z')

    it('should save the subscription with the current date and return it with its id', async () => {
        const feedSubscriptionRepository = inMemoryFeedSubscriptionRepository()
        const subscribe = subscribeToFeed({ feedSubscriptionRepository, clock: fixedClock(now) })

        const subscription = await subscribe(' https://blog.example.com/feed.xml ')

        expect(subscription).toEqual({ id: 1, url: 'https://blog.example.com/feed.xml', createdAt: now })
        expect(feedSubscriptionRepository.subscriptions).toEqual([subscription])
    })

    it('should refuse an url already subscribed', async () => {
        const existing = { id: 7, url: 'https://blog.example.com/feed.xml', createdAt: now }
        const feedSubscriptionRepository = inMemoryFeedSubscriptionRepository([existing])
        const subscribe = subscribeToFeed({ feedSubscriptionRepository, clock: fixedClock(now) })

        await expect(subscribe('https://blog.example.com/feed.xml ')).rejects.toThrow(
            new FeedAlreadySubscribedError('https://blog.example.com/feed.xml')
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

        await expect(subscribe('https://blog.example.com/feed.xml')).rejects.toThrow(
            new FeedAlreadySubscribedError('https://blog.example.com/feed.xml')
        )
        expect(feedSubscriptionRepository.subscriptions).toEqual([existing])
    })

    it('should not save an invalid url', async () => {
        const existing = { id: 7, url: 'https://blog.example.com/feed.xml', createdAt: now }
        const feedSubscriptionRepository = inMemoryFeedSubscriptionRepository([existing])
        const subscribe = subscribeToFeed({ feedSubscriptionRepository, clock: fixedClock(now) })

        await expect(subscribe('ftp://example.com/feed.xml')).rejects.toThrow(
            new InvalidFeedSubscriptionError('Seules les URLs http et https sont acceptées')
        )
        expect(feedSubscriptionRepository.subscriptions).toEqual([existing])
    })
})
