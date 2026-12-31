import { ThumbnailError } from '@/src/core/domain/food/food-errors'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { ThumbnailFetcher } from '@/src/core/ports/thumbnail-fetcher'
import { ok, Result } from '@/src/core/shared/result'

export const copyThumbnail = async (
    thumbnailFetcher: ThumbnailFetcher,
    url: string | null
): Promise<Result<Thumbnail | null, ThumbnailError>> => (url === null ? ok(null) : thumbnailFetcher.fetch(url))
