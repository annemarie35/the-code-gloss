import { ThumbnailError } from '@/src/core/domain/food/food-errors'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { Result } from '@/src/core/shared/result'

export interface ThumbnailFetcher {
    /** The image at this address, or why it cannot or must not be copied. */
    fetch(url: string): Promise<Result<Thumbnail, ThumbnailError>>
}
