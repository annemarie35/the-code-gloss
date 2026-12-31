import { describe, expect, it } from 'vitest'
import { copyThumbnail } from '@/src/core/usecases/food/copy-thumbnail'
import { thumbnailUnavailable } from '@/src/core/domain/food/food-errors'
import { err, ok } from '@/src/core/shared/result'
import { aThumbnail } from '@/__tests__/fakes/in-memory-food-repository'
import { fakeThumbnailFetcher } from '@/__tests__/fakes/fake-thumbnail-fetcher'

describe('copyThumbnail', () => {
    it('should give no thumbnail without an address, and fetch nothing', async () => {
        const fetcher = fakeThumbnailFetcher()

        expect(await copyThumbnail(fetcher, null)).toEqual(ok(null))
        expect(fetcher.fetchedUrls).toEqual([])
    })

    it('should give the thumbnail fetched from the address', async () => {
        const fetcher = fakeThumbnailFetcher({ 'https://example.com/a.png': aThumbnail() })

        expect(await copyThumbnail(fetcher, 'https://example.com/a.png')).toEqual(ok(aThumbnail()))
    })

    it('should give why the thumbnail cannot be fetched', async () => {
        expect(await copyThumbnail(fakeThumbnailFetcher(), 'https://example.com/b.png')).toEqual(
            err(thumbnailUnavailable('https://example.com/b.png', 'inconnue du faux téléchargeur'))
        )
    })
})
