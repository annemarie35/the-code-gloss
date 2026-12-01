import { describe, expect, expectTypeOf, it } from 'vitest'
import { feedErrorStatus } from '@/src/adapters/api/feed-error-status'
import { FeedError } from '@/src/core/domain/feed/feed-errors'

describe('feedErrorStatus', () => {
    it.each([
        ['invalid-url', 400],
        ['already-subscribed', 409],
        ['not-found', 404],
        ['unavailable', 502]
    ] as const)('should answer %s with %i', (kind, status) => {
        expect(feedErrorStatus[kind]).toBe(status)
    })

    it('should give a status to every kind of feed error, and to nothing else', () => {
        expectTypeOf<keyof typeof feedErrorStatus>().toEqualTypeOf<FeedError['kind']>()
    })
})
