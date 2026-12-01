import { describe, expect, it } from 'vitest'
import { orThrowFeedError, toFeedException } from '@/src/composition/feed-error-bridge'
import {
    FeedAlreadySubscribedError,
    feedAlreadySubscribed,
    feedInvalidUrl,
    feedNotFound,
    FeedSubscriptionNotFoundError,
    feedUnavailable,
    FeedUnavailableError,
    InvalidFeedSubscriptionError
} from '@/src/core/domain/feed/feed-errors'
import { err, ok } from '@/src/core/shared/result'

describe('toFeedException', () => {
    it.each([
        [feedInvalidUrl('URL de flux invalide : x'), new InvalidFeedSubscriptionError('URL de flux invalide : x')],
        [feedAlreadySubscribed('https://a.example.com/'), new FeedAlreadySubscribedError('https://a.example.com/')],
        [feedNotFound(3), new FeedSubscriptionNotFoundError(3)],
        [
            feedUnavailable('https://a.example.com/', 'délai dépassé'),
            new FeedUnavailableError('https://a.example.com/', 'délai dépassé')
        ]
    ])('should give back the exception the adapters still catch for %o', (error, exception) => {
        const thrown = toFeedException(error)

        expect(thrown).toBeInstanceOf(exception.constructor)
        expect(thrown).toEqual(exception)
    })

    it('should keep the reason of an unavailable feed for the server logs', () => {
        expect(toFeedException(feedUnavailable('https://a.example.com/', 'délai dépassé'))).toMatchObject({
            reason: 'délai dépassé'
        })
    })
})

describe('orThrowFeedError', () => {
    it('should give the value of a use case that succeeds, with its arguments', async () => {
        const useCase = orThrowFeedError(async (a: number, b: number) => ok(a + b))

        expect(await useCase(1, 2)).toBe(3)
    })

    it('should throw the exception of a use case that returns an error', async () => {
        const useCase = orThrowFeedError(async (id: number) => err(feedNotFound(id)))

        await expect(useCase(3)).rejects.toThrow(new FeedSubscriptionNotFoundError(3))
    })
})
