import { describe, expect, it } from 'vitest'
import { copyCover } from '@/src/core/usecases/books/copy-cover'
import { coverUnavailable } from '@/src/core/domain/book/book-errors'
import { err, ok } from '@/src/core/shared/result'
import { aThumbnail } from '@/__tests__/fakes/in-memory-food-repository'
import { fakeThumbnailFetcher } from '@/__tests__/fakes/fake-thumbnail-fetcher'

const COVER_URL = 'https://covers.openlibrary.org/b/id/1-M.jpg'

describe('copyCover', () => {
    it('should copy nothing without an address', async () => {
        const fetcher = fakeThumbnailFetcher()

        expect(await copyCover(fetcher, null)).toEqual(ok(null))
        expect(fetcher.fetchedUrls).toEqual([])
    })

    it('should copy the image at the address', async () => {
        expect(await copyCover(fakeThumbnailFetcher({ [COVER_URL]: aThumbnail() }), COVER_URL)).toEqual(
            ok(aThumbnail())
        )
    })

    it('should turn a failed download into a cover error', async () => {
        expect(await copyCover(fakeThumbnailFetcher(), COVER_URL)).toEqual(
            err(coverUnavailable(COVER_URL, 'inconnue du faux téléchargeur'))
        )
    })
})
