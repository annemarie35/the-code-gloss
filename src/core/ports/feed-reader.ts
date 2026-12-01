import { FeedUnavailable } from '@/src/core/domain/feed/feed-errors'
import { Result } from '@/src/core/shared/result'

export interface FeedReader {
    /** Raw document of the feed, or why it cannot or must not be read. */
    read(url: string): Promise<Result<string, FeedUnavailable>>
}
