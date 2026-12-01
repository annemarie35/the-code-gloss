import { Feed } from '@/src/core/domain/models/Feed'
import { parseFeed } from '@/src/core/domain/feed/parse-feed'
import { feedNotFound, FeedNotFound, FeedUnavailable } from '@/src/core/domain/feed/feed-errors'
import { FeedSubscriptionRepository } from '@/src/core/ports/feed-subscription-repository'
import { FeedReader } from '@/src/core/ports/feed-reader'
import { err, ok, Result } from '@/src/core/shared/result'

type Deps = { feedSubscriptionRepository: FeedSubscriptionRepository; feedReader: FeedReader }

export const readFeed =
    ({ feedSubscriptionRepository, feedReader }: Deps) =>
    async (id: number): Promise<Result<Feed, FeedNotFound | FeedUnavailable>> => {
        const subscription = await feedSubscriptionRepository.findById(id)
        if (!subscription) return err(feedNotFound(id))
        const document = await feedReader.read(subscription.url)
        if (!document.ok) return document
        return ok(parseFeed(document.value))
    }
