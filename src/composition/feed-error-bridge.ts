import {
    FeedAlreadySubscribedError,
    FeedError,
    FeedSubscriptionNotFoundError,
    FeedUnavailableError,
    InvalidFeedSubscriptionError
} from '@/src/core/domain/feed/feed-errors'
import { Result } from '@/src/core/shared/result'

// Transition (ADR 003): the controller and the MCP server still catch the old exceptions.
// Steps 9 and 10 of plans/gestion-erreurs.md make them read the Result, then delete this bridge.
export const toFeedException = (error: FeedError): Error => {
    switch (error.kind) {
        case 'invalid-url':
            return new InvalidFeedSubscriptionError(error.message)
        case 'already-subscribed':
            return new FeedAlreadySubscribedError(error.url)
        case 'not-found':
            return new FeedSubscriptionNotFoundError(error.id)
        case 'unavailable':
            return new FeedUnavailableError(error.url, error.reason)
    }
}

export const orThrowFeedError =
    <A extends unknown[], T>(useCase: (...args: A) => Promise<Result<T, FeedError>>) =>
    async (...args: A): Promise<T> => {
        const result = await useCase(...args)
        if (!result.ok) throw toFeedException(result.error)
        return result.value
    }
