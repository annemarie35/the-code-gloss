import { describe, expect, it } from 'vitest'
import { updateBook } from '@/src/core/usecases/books/update-book'
import { bookNotFound, duplicateIsbn, invalidBook, invalidCover } from '@/src/core/domain/book/book-errors'
import { err, ok } from '@/src/core/shared/result'
import { aBook, inMemoryBookRepository } from '@/__tests__/fakes/in-memory-book-repository'
import { aThumbnail } from '@/__tests__/fakes/in-memory-food-repository'
import { fakeThumbnailFetcher } from '@/__tests__/fakes/fake-thumbnail-fetcher'
import { fixedClock } from '@/__tests__/fakes/fixed-clock'

const NOW = new Date('2026-12-31T10:00:00.000Z')
const COVER_URL = 'https://covers.openlibrary.org/b/id/1-M.jpg'
const OLD_COVER = aThumbnail({ contentType: 'image/gif', bytes: new Uint8Array([0x47, 0x49, 0x46]) })
const NEW_COVER = aThumbnail()
const EXISTING = aBook({ id: 7 })
const OTHER = aBook({ id: 8, isbn: '9780321146533', title: 'Test-Driven Development' })
const INPUT = {
    isbn: '9780321125217',
    title: 'Domain-Driven Design',
    authors: 'Eric Evans',
    publishedYear: 2004,
    tags: 'DDD, Modeling',
    themes: ['DDD', 'DESIGN']
}
const REVISED = {
    ...EXISTING,
    subtitle: null,
    publisher: null,
    publishedYear: 2004,
    pageCount: null,
    note: null,
    tags: 'DDD, Modeling',
    themes: ['DDD', 'DESIGN'],
    updatedAt: NOW
}

const setup = (fetcher = fakeThumbnailFetcher({ [COVER_URL]: NEW_COVER })) => {
    const bookRepository = inMemoryBookRepository([EXISTING, OTHER], { 7: OLD_COVER })
    const update = updateBook({ bookRepository, thumbnailFetcher: fetcher, clock: fixedClock(NOW) })
    return { bookRepository, fetcher, update }
}

describe('updateBook', () => {
    it('should revise the fields, keep the creation date and date the change now', async () => {
        const { bookRepository, update } = setup()

        expect(await update(7, INPUT)).toEqual(ok({ ...REVISED, hasCover: true }))
        expect(await bookRepository.findById(7)).toEqual({ ...REVISED, hasCover: true })
    })

    it('should keep the cover when no new address is given', async () => {
        const { bookRepository, fetcher, update } = setup()

        await update(7, { ...INPUT, coverUrl: ' ' })

        expect(await bookRepository.findCover(7)).toEqual(OLD_COVER)
        expect(fetcher.fetchedUrls).toEqual([])
    })

    it('should replace the cover with the one copied from a new address', async () => {
        const { bookRepository, update } = setup()

        await update(7, { ...INPUT, coverUrl: COVER_URL })

        expect(await bookRepository.findCover(7)).toEqual(NEW_COVER)
    })

    it('should remove the cover when asked', async () => {
        const { bookRepository, update } = setup()

        expect(await update(7, { ...INPUT, removeCover: true })).toEqual(ok({ ...REVISED, hasCover: false }))
        expect(await bookRepository.findCover(7)).toBeNull()
    })

    it('should take a new address over the removal', async () => {
        const { bookRepository, update } = setup()

        await update(7, { ...INPUT, coverUrl: COVER_URL, removeCover: true })

        expect(await bookRepository.findCover(7)).toEqual(NEW_COVER)
    })

    it('should refuse an invalid book and leave it unchanged', async () => {
        const { bookRepository, update } = setup()

        expect(await update(7, { ...INPUT, title: '' })).toEqual(err(invalidBook('The title is required')))
        expect(await bookRepository.findById(7)).toEqual({ ...EXISTING, hasCover: true })
    })

    it('should refuse an invalid cover address', async () => {
        const { update } = setup()

        expect(await update(7, { ...INPUT, coverUrl: 'not an address' })).toEqual(
            err(invalidCover('The cover address is invalid'))
        )
    })

    it('should say when no book has this id, without fetching the cover', async () => {
        const { fetcher, update } = setup()

        expect(await update(99, { ...INPUT, coverUrl: COVER_URL })).toEqual(err(bookNotFound(99)))
        expect(fetcher.fetchedUrls).toEqual([])
    })

    it('should refuse the ISBN of another book', async () => {
        const { update } = setup()

        expect(await update(7, { ...INPUT, isbn: '0321146530' })).toEqual(err(duplicateIsbn('9780321146533')))
    })
})
