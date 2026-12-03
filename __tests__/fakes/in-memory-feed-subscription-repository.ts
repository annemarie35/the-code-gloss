import { PersistedFeedSubscription } from '@/src/core/domain/feed/FeedSubscription'
import { feedAlreadySubscribed } from '@/src/core/domain/feed/feed-errors'
import { err, ok } from '@/src/core/shared/result'
import { FeedSubscriptionRepository } from '@/src/core/ports/feed-subscription-repository'
import { Clock } from '@/src/core/ports/clock'

export const inMemoryFeedSubscriptionRepository = (
    initial: PersistedFeedSubscription[] = []
): FeedSubscriptionRepository & { subscriptions: PersistedFeedSubscription[] } => {
    const subscriptions = [...initial]
    let nextId = subscriptions.reduce((max, s) => Math.max(max, s.id), 0) + 1
    return {
        subscriptions,
        async save(subscription) {
            // Same as the UNIQUE constraint on feed_subscriptions.url
            if (subscriptions.some((s) => s.url === subscription.url)) {
                return err(feedAlreadySubscribed(subscription.url))
            }
            const saved = { ...subscription, id: nextId++ }
            subscriptions.push(saved)
            return ok(saved)
        },
        async findAll() {
            return [...subscriptions]
        },
        async findByUrl(url) {
            return subscriptions.find((s) => s.url === url) ?? null
        },
        async findById(id) {
            return subscriptions.find((s) => s.id === id) ?? null
        },
        async delete(id) {
            const index = subscriptions.findIndex((s) => s.id === id)
            if (index !== -1) subscriptions.splice(index, 1)
        }
    }
}

export const fixedClock = (date: Date): Clock => ({ now: () => date })
