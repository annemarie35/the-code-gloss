import { describe, expect, it } from 'vitest'
import { addBook } from '@/src/core/usecases/books/add-book'
import {
    coverUnavailable,
    duplicateIsbn,
    invalidBook,
    invalidCover,
    invalidIsbn
} from '@/src/core/domain/book/book-errors'
import { invalidThumbnail } from '@/src/core/domain/food/food-errors'
import { err, ok } from '@/src/core/shared/result'
import { aBook, inMemoryBookRepository } from '@/__tests__/fakes/in-memory-book-repository'
import { aThumbnail } from '@/__tests__/fakes/in-memory-food-repository'
import { fakeThumbnailFetcher } from '@/__tests__/fakes/fake-thumbnail-fetcher'
import { fixedClock } from '@/__tests__/fakes/fixed-clock'

const NOW = new Date('2026-12-31T10:00:00.000Z')
const COVER_URL = 'https://covers.openlibrary.org/b/id/240727-M.jpg'
const COVER = aThumbnail({ contentType: 'image/jpeg', bytes: new Uint8Array([0xff, 0xd8, 0xff]) })
const INPUT = {
    isbn: '0-321-12521-5',
    title: 'Domain-Driven Design',
    subtitle: 'Tackling Complexity in the Heart of Software',
    authors: 'Eric Evans',
    publisher: 'Addison-Wesley',
    publishedYear: 2003,
    pageCount: 529,
    note: 'The blue book.',
    tags: 'DDD',
    themes: ['DDD']
}
const SAVED = aBook({ id: 1, createdAt: NOW, updatedAt: NOW })

const setup = (fetcher = fakeThumbnailFetcher({ [COVER_URL]: COVER }), books = inMemoryBookRepository()) => ({
    bookRepository: books,
    fetcher,
    add: addBook({ bookRepository: books, thumbnailFetcher: fetcher, clock: fixedClock(NOW) })
})

describe('addBook', () => {
    it('should save a book without a cover, dated now, under its ISBN-13', async () => {
        const { bookRepository, fetcher, add } = setup()

        expect(await add(INPUT)).toEqual(ok(SAVED))
        expect(await bookRepository.findAll()).toEqual([SAVED])
        expect(fetcher.fetchedUrls).toEqual([])
    })

    it('should save the cover copied from its address', async () => {
        const { bookRepository, add } = setup()

        expect(await add({ ...INPUT, coverUrl: COVER_URL })).toEqual(ok({ ...SAVED, hasCover: true }))
        expect(await bookRepository.findCover(1)).toEqual(COVER)
    })

    it('should refuse an invalid book without copying its cover', async () => {
        const { bookRepository, fetcher, add } = setup()

        expect(await add({ ...INPUT, title: ' ', coverUrl: COVER_URL })).toEqual(
            err(invalidBook('The title is required'))
        )
        expect(fetcher.fetchedUrls).toEqual([])
        expect(await bookRepository.findAll()).toEqual([])
    })

    it('should refuse an invalid ISBN', async () => {
        const { add } = setup()

        expect(await add({ ...INPUT, isbn: '123' })).toEqual(
            err(invalidIsbn('The ISBN must have 10 or 13 digits, hyphens and spaces allowed'))
        )
    })

    it('should refuse an invalid cover address without fetching it', async () => {
        const { fetcher, add } = setup()

        expect(await add({ ...INPUT, coverUrl: 'ftp://covers.openlibrary.org/a.jpg' })).toEqual(
            err(invalidCover('The cover address must start with http:// or https://'))
        )
        expect(fetcher.fetchedUrls).toEqual([])
    })

    it('should refuse a cover that is not an accepted image, and save nothing', async () => {
        const { bookRepository, add } = setup(fakeThumbnailFetcher({ [COVER_URL]: invalidThumbnail('SVG') }))

        expect(await add({ ...INPUT, coverUrl: COVER_URL })).toEqual(
            err(invalidCover('The cover must be a PNG, JPEG, WebP or GIF image of 1 MiB at most'))
        )
        expect(await bookRepository.findAll()).toEqual([])
    })

    it('should refuse a cover that cannot be downloaded, and save nothing', async () => {
        const { bookRepository, add } = setup(fakeThumbnailFetcher())

        expect(await add({ ...INPUT, coverUrl: COVER_URL })).toEqual(
            err(coverUnavailable(COVER_URL, 'inconnue du faux téléchargeur'))
        )
        expect(await bookRepository.findAll()).toEqual([])
    })

    it('should refuse a second book with the same ISBN, typed in another form', async () => {
        const { add } = setup(undefined, inMemoryBookRepository([aBook({ id: 4 })]))

        expect(await add({ ...INPUT, isbn: '978-0-321-12521-7' })).toEqual(err(duplicateIsbn('9780321125217')))
    })
})
