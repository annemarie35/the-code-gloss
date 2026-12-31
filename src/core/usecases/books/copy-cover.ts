import { CoverError } from '@/src/core/domain/book/book-errors'
import { coverErrorOf } from '@/src/core/domain/book/cover'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { ThumbnailFetcher } from '@/src/core/ports/thumbnail-fetcher'
import { err, ok, Result } from '@/src/core/shared/result'

export const copyCover = async (
    thumbnailFetcher: ThumbnailFetcher,
    url: string | null
): Promise<Result<Thumbnail | null, CoverError>> => {
    if (url === null) return ok(null)
    const cover = await thumbnailFetcher.fetch(url)
    return cover.ok ? cover : err(coverErrorOf(cover.error))
}
