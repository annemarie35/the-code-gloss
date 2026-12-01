import { FeedError } from '@/src/core/domain/feed/feed-errors'

// The only place where a feed error becomes an HTTP status (ADR 003): a kind without a status fails type-check
export const feedErrorStatus = {
    'invalid-url': 400,
    'already-subscribed': 409,
    'not-found': 404,
    unavailable: 502
} as const satisfies Record<FeedError['kind'], number>
