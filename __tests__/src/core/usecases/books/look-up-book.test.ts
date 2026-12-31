import { describe, expect, it } from 'vitest'
import { lookUpBook } from '@/src/core/usecases/books/look-up-book'
import { bookMetadataNotFound, bookMetadataUnavailable, invalidIsbn } from '@/src/core/domain/book/book-errors'
import { err, ok } from '@/src/core/shared/result'
import { fakeBookMetadataProvider, someBookMetadata } from '@/__tests__/fakes/fake-book-metadata-provider'

const DDD = someBookMetadata()

describe('lookUpBook', () => {
    it('should ask the provider for the ISBN-13 of an ISBN-10', async () => {
        const provider = fakeBookMetadataProvider({ '9780321125217': DDD })

        expect(await lookUpBook({ bookMetadataProvider: provider })('0-321-12521-5')).toEqual(ok(DDD))
        expect(provider.requestedIsbns).toEqual(['9780321125217'])
    })

    it('should refuse an invalid ISBN without asking the provider', async () => {
        const provider = fakeBookMetadataProvider({ '9780321125217': DDD })

        expect(await lookUpBook({ bookMetadataProvider: provider })('9780321125218')).toEqual(
            err(invalidIsbn('The check digit of the ISBN is wrong'))
        )
        expect(provider.requestedIsbns).toEqual([])
    })

    it('should say when the provider does not know the book', async () => {
        const provider = fakeBookMetadataProvider()

        expect(await lookUpBook({ bookMetadataProvider: provider })('9780321146533')).toEqual(
            err(bookMetadataNotFound('9780321146533'))
        )
    })

    it('should say when the provider does not answer', async () => {
        const unavailable = bookMetadataUnavailable('9780321125217', 'timeout')
        const provider = fakeBookMetadataProvider({ '9780321125217': unavailable })

        expect(await lookUpBook({ bookMetadataProvider: provider })('9780321125217')).toEqual(err(unavailable))
    })
})
