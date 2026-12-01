import { createFeedSubscription, PersistedFeedSubscription } from '@/src/core/domain/feed/FeedSubscription'
import { feedAlreadySubscribed, FeedAlreadySubscribed, FeedInvalidUrl } from '@/src/core/domain/feed/feed-errors'
import { FeedSubscriptionRepository } from '@/src/core/ports/feed-subscription-repository'
import { Clock } from '@/src/core/ports/clock'
import { err, Result } from '@/src/core/shared/result'

type Deps = { feedSubscriptionRepository: FeedSubscriptionRepository; clock: Clock }

export const subscribeToFeed =
    ({ feedSubscriptionRepository, clock }: Deps) =>
    async (url: string): Promise<Result<PersistedFeedSubscription, FeedInvalidUrl | FeedAlreadySubscribed>> => {
        const created = createFeedSubscription(url, clock.now())

        if (!created.ok) return created

        const subscription = created.value

        if (await feedSubscriptionRepository.findByUrl(subscription.url)) {
            return err(feedAlreadySubscribed(subscription.url))
        }

        return feedSubscriptionRepository.save(subscription)
    }
