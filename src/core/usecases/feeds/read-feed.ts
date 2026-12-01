import { Feed } from '@/src/core/domain/models/Feed'
import { parseFeed } from '@/src/core/domain/feed/parse-feed'
import { FeedSubscriptionNotFoundError, FeedUnavailableError } from '@/src/core/domain/feed/feed-errors'
import { FeedSubscriptionRepository } from '@/src/core/ports/feed-subscription-repository'
import { FeedReader } from '@/src/core/ports/feed-reader'

type Deps = { feedSubscriptionRepository: FeedSubscriptionRepository; feedReader: FeedReader }

export const readFeed =
    ({ feedSubscriptionRepository, feedReader }: Deps) =>
    async (id: number): Promise<Feed> => {
        const subscription = await feedSubscriptionRepository.findById(id)
        if (!subscription) throw new FeedSubscriptionNotFoundError(id)
        const document = await feedReader.read(subscription.url)
        if (!document.ok) throw new FeedUnavailableError(document.error.url, document.error.reason)
        return parseFeed(document.value)
    }
