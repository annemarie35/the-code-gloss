import { ThumbnailError, thumbnailUnavailable } from '@/src/core/domain/food/food-errors'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { ThumbnailFetcher } from '@/src/core/ports/thumbnail-fetcher'
import { err, ok } from '@/src/core/shared/result'

export const fakeThumbnailFetcher = (
    thumbnailsByUrl: Record<string, Thumbnail | ThumbnailError> = {}
): ThumbnailFetcher & { fetchedUrls: string[] } => {
    const fetchedUrls: string[] = []
    return {
        fetchedUrls,
        async fetch(url) {
            fetchedUrls.push(url)
            const found = thumbnailsByUrl[url]
            if (found === undefined) return err(thumbnailUnavailable(url, 'inconnue du faux téléchargeur'))
            return 'kind' in found ? err(found) : ok(found)
        }
    }
}
