import { FeedSubscription, PersistedFeedSubscription } from '@/src/core/domain/feed/FeedSubscription'
import { FeedAlreadySubscribed } from '@/src/core/domain/feed/feed-errors'
import { Result } from '@/src/core/shared/result'

export interface FeedSubscriptionRepository {
    save(subscription: FeedSubscription): Promise<Result<PersistedFeedSubscription, FeedAlreadySubscribed>>
    findAll(): Promise<PersistedFeedSubscription[]>
    findByUrl(url: string): Promise<PersistedFeedSubscription | null>
    findById(id: number): Promise<PersistedFeedSubscription | null>
    delete(id: number): Promise<void>
}
