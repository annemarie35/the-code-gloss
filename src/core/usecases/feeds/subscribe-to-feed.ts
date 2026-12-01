import { createFeedSubscription, PersistedFeedSubscription } from '@/src/core/domain/feed/FeedSubscription'
import { FeedAlreadySubscribedError, InvalidFeedSubscriptionError } from '@/src/core/domain/feed/feed-errors'
import { FeedSubscriptionRepository } from '@/src/core/ports/feed-subscription-repository'
import { Clock } from '@/src/core/ports/clock'

type Deps = { feedSubscriptionRepository: FeedSubscriptionRepository; clock: Clock }

export const subscribeToFeed =
    ({ feedSubscriptionRepository, clock }: Deps) =>
    async (url: string): Promise<PersistedFeedSubscription> => {
        const created = createFeedSubscription(url, clock.now())

        if (!created.ok) throw new InvalidFeedSubscriptionError(created.error.message)

        const subscription = created.value

        if (await feedSubscriptionRepository.findByUrl(subscription.url)) {
            throw new FeedAlreadySubscribedError(subscription.url)
        }

        const saved = await feedSubscriptionRepository.save(subscription)

        if (!saved.ok) throw new FeedAlreadySubscribedError(saved.error.url)

        return saved.value
    }
