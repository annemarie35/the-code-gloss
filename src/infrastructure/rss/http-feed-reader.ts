import { FeedReader } from '@/src/core/ports/feed-reader'
import { feedUnavailable } from '@/src/core/domain/feed/feed-errors'
import { err, ok } from '@/src/core/shared/result'
import { guardedDownload, GuardedDownloadOptions } from '@/src/infrastructure/http/guarded-download'

type Options = Partial<
    Pick<GuardedDownloadOptions, 'lookup' | 'isAllowedAddress' | 'timeoutMs' | 'maxBytes' | 'maxRedirects'>
>

const FEED_CONTENT_TYPE = /\b(xml|rss|atom)\b/i

export const httpFeedReader = ({ maxBytes = 2 * 1024 * 1024, ...options }: Options = {}): FeedReader => {
    const download = guardedDownload({
        ...options,
        maxBytes,
        accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
        userAgent: 'code-gloss feed reader',
        acceptsContentType: (contentType) => FEED_CONTENT_TYPE.test(contentType)
    })

    return {
        async read(url) {
            const downloaded = await download(url)
            if (!downloaded.ok) return err(feedUnavailable(url, downloaded.error.reason))
            return ok(downloaded.value.toString('utf-8'))
        }
    }
}
