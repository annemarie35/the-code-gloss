import { invalidThumbnail, thumbnailUnavailable } from '@/src/core/domain/food/food-errors'
import { MAX_THUMBNAIL_BYTES } from '@/src/core/domain/food/thumbnail'
import { ThumbnailFetcher } from '@/src/core/ports/thumbnail-fetcher'
import { err, ok } from '@/src/core/shared/result'
import { guardedDownload, GuardedDownloadOptions } from '@/src/infrastructure/http/guarded-download'
import { imageContentType } from './image-signature'

type Options = Partial<Pick<GuardedDownloadOptions, 'lookup' | 'isAllowedAddress' | 'timeoutMs' | 'maxRedirects'>>

export const httpThumbnailFetcher = (options: Options = {}): ThumbnailFetcher => {
    const download = guardedDownload({
        ...options,
        maxBytes: MAX_THUMBNAIL_BYTES,
        accept: 'image/png, image/jpeg, image/webp, image/gif',
        userAgent: 'code-gloss thumbnail fetcher'
    })

    return {
        async fetch(url) {
            const downloaded = await download(url)
            if (!downloaded.ok) {
                return downloaded.error.kind === 'too-large'
                    ? err(invalidThumbnail('La miniature ne doit pas dépasser 1 Mio'))
                    : err(thumbnailUnavailable(url, downloaded.error.reason))
            }
            const contentType = imageContentType(downloaded.value)
            if (contentType === null) {
                return err(invalidThumbnail("La miniature n'est pas une image PNG, JPEG, WebP ou GIF"))
            }
            return ok({ contentType, bytes: new Uint8Array(downloaded.value) })
        }
    }
}
