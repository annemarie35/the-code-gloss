import { FeedReader } from '@/src/core/ports/feed-reader'
import { feedUnavailable } from '@/src/core/domain/feed/feed-errors'
import { err, ok } from '@/src/core/shared/result'

export const fakeFeedReader = (documentsByUrl: Record<string, string>): FeedReader & { readUrls: string[] } => {
    const readUrls: string[] = []
    return {
        readUrls,
        async read(url) {
            readUrls.push(url)
            const document = documentsByUrl[url]
            if (document === undefined) return err(feedUnavailable(url, 'inconnu du faux lecteur'))
            return ok(document)
        }
    }
}
