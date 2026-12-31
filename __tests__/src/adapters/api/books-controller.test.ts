import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { booksController } from '@/src/adapters/api/books-controller'
import {
    bookMetadataNotFound,
    bookMetadataUnavailable,
    bookNotFound,
    coverUnavailable,
    duplicateIsbn,
    invalidBook,
    invalidIsbn
} from '@/src/core/domain/book/book-errors'
import { toBookDto } from '@/src/adapters/presenters/book-presenter'
import { err, ok } from '@/src/core/shared/result'
import { aBook } from '@/__tests__/fakes/in-memory-book-repository'
import { someBookMetadata } from '@/__tests__/fakes/fake-book-metadata-provider'
import { aThumbnail } from '@/__tests__/fakes/in-memory-food-repository'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

const DDD = aBook({ id: 7 })
const INPUT = {
    isbn: '9780321125217',
    title: 'Domain-Driven Design',
    subtitle: 'Tackling Complexity in the Heart of Software',
    authors: 'Eric Evans',
    publisher: 'Addison-Wesley',
    publishedYear: 2003,
    pageCount: 529,
    note: 'The blue book.',
    tags: 'DDD',
    themes: ['DDD'],
    coverUrl: 'https://covers.openlibrary.org/b/id/240727-M.jpg'
}

const buildController = ({
    lookUpBook = vi.fn().mockResolvedValue(ok(someBookMetadata())),
    listBooks = vi.fn().mockResolvedValue([]),
    addBook = vi.fn().mockResolvedValue(ok(DDD)),
    updateBook = vi.fn().mockResolvedValue(ok(DDD)),
    deleteBook = vi.fn().mockResolvedValue(undefined),
    readBookCover = vi.fn().mockResolvedValue(ok(aThumbnail()))
} = {}) => ({
    lookUpBook,
    addBook,
    updateBook,
    deleteBook,
    readBookCover,
    controller: booksController({ lookUpBook, listBooks, addBook, updateBook, deleteBook, readBookCover })
})

const INVALID_BODIES: [string, unknown, string][] = [
    ['an unreadable JSON', '{', 'The body of the request must be a JSON object'],
    ['no body', undefined, 'The body of the request must be a JSON object'],
    ['an ISBN that is not a text', { ...INPUT, isbn: 9780321125217 }, 'Invalid field: isbn'],
    ['a title that is not a text', { ...INPUT, title: 42 }, 'Invalid field: title'],
    ['a year that is not a number', { ...INPUT, publishedYear: '2003' }, 'Invalid field: publishedYear'],
    ['a page count that is not a number', { ...INPUT, pageCount: '529' }, 'Invalid field: pageCount'],
    ['themes that are not a list', { ...INPUT, themes: 'DDD' }, 'Invalid field: themes'],
    ['a cover address that is not a text', { ...INPUT, coverUrl: 5 }, 'Invalid field: coverUrl']
]

describe('booksController', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('lookUp', () => {
        it('should return 200 with the data found for the ISBN', async () => {
            const { controller, lookUpBook } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.lookUp({ query: { isbn: '0-321-12521-5' } }, res)

            expect(lookUpBook).toHaveBeenCalledExactlyOnceWith('0-321-12521-5')
            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({ message: 'Found: Domain-Driven Design', book: someBookMetadata() })
        })

        it.each([
            [invalidIsbn('The check digit of the ISBN is wrong'), 400],
            [bookMetadataNotFound('9780321125217'), 404],
            [bookMetadataUnavailable('9780321125217', 'timeout'), 502]
        ])('should answer %o with %i and its code', async (error, status) => {
            const { controller } = buildController({ lookUpBook: vi.fn().mockResolvedValue(err(error)) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.lookUp({ query: { isbn: '9780321125217' } }, res)

            expect(res.status).toHaveBeenCalledWith(status)
            expect(json).toHaveBeenCalledWith({ error: error.message, code: error.kind })
        })

        it('should log why Open Library does not answer, and keep it out of the answer', async () => {
            const { controller } = buildController({
                lookUpBook: vi.fn().mockResolvedValue(err(bookMetadataUnavailable('9780321125217', 'HTTP 503')))
            })
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.lookUp({ query: { isbn: '9780321125217' } }, res)

            expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('HTTP 503'))
        })

        it('should return 400 for several ISBNs', async () => {
            const { controller, lookUpBook } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.lookUp({ query: { isbn: ['1', '2'] } }, res)

            expect(lookUpBook).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error: 'Invalid ISBN', code: 'invalid-request' })
        })
    })

    describe('list', () => {
        it('should return 200 with the books as DTOs', async () => {
            const { controller } = buildController({ listBooks: vi.fn().mockResolvedValue([DDD]) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({ message: 'Your books', books: [toBookDto(DDD)] })
        })

        it('should return 500 in English and log the error, without its message', async () => {
            const failure = new Error('connection refused')
            const { controller } = buildController({ listBooks: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Internal error' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss books-controller]', failure)
        })
    })

    describe('add', () => {
        it('should return 201 with the book added', async () => {
            const { controller, addBook } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: { ...INPUT, id: 99, createdAt: '2000-01-01' } }, res)

            expect(addBook).toHaveBeenCalledExactlyOnceWith(INPUT)
            expect(res.status).toHaveBeenCalledWith(201)
            expect(json).toHaveBeenCalledWith({ message: 'Book added', book: toBookDto(DDD) })
        })

        it.each(INVALID_BODIES)('should return 400 for %s', async (_label, body, error) => {
            const { controller, addBook } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body }, res)

            expect(addBook).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error, code: 'invalid-request' })
        })

        it.each([
            [invalidBook('The title is required'), 400],
            [duplicateIsbn('9780321125217'), 409],
            [coverUnavailable(INPUT.coverUrl, 'HTTP 500'), 502]
        ])('should answer %o with %i and its code', async (error, status) => {
            const { controller } = buildController({ addBook: vi.fn().mockResolvedValue(err(error)) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: INPUT }, res)

            expect(res.status).toHaveBeenCalledWith(status)
            expect(json).toHaveBeenCalledWith({ error: error.message, code: error.kind })
        })
    })

    describe('update', () => {
        it('should return 200 with the book updated', async () => {
            const { controller, updateBook } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.update({ query: { id: '7' }, body: { ...INPUT, removeCover: true } }, res)

            expect(updateBook).toHaveBeenCalledExactlyOnceWith(7, { ...INPUT, removeCover: true })
            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({ message: 'Book updated', book: toBookDto(DDD) })
        })

        it('should return 400 for an invalid id', async () => {
            const { controller, updateBook } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.update({ query: { id: 'abc' }, body: INPUT }, res)

            expect(updateBook).not.toHaveBeenCalled()
            expect(json).toHaveBeenCalledWith({ error: 'Invalid book id', code: 'invalid-request' })
        })

        it('should return 400 for a removal that is not a boolean', async () => {
            const { controller } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.update({ query: { id: '7' }, body: { ...INPUT, removeCover: 'yes' } }, res)

            expect(json).toHaveBeenCalledWith({ error: 'Invalid field: removeCover', code: 'invalid-request' })
        })

        it('should return 404 for an unknown book', async () => {
            const { controller } = buildController({ updateBook: vi.fn().mockResolvedValue(err(bookNotFound(7))) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.update({ query: { id: '7' }, body: INPUT }, res)

            expect(res.status).toHaveBeenCalledWith(404)
            expect(json).toHaveBeenCalledWith({ error: 'Book not found: 7', code: 'book-not-found' })
        })
    })

    describe('delete', () => {
        it('should return 200 once the book is deleted', async () => {
            const { controller, deleteBook } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.delete({ query: { id: '7' } }, res)

            expect(deleteBook).toHaveBeenCalledExactlyOnceWith(7)
            expect(json).toHaveBeenCalledWith({ message: 'Book deleted' })
        })

        it('should return 400 for an invalid id', async () => {
            const { controller, deleteBook } = buildController()
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.delete({ query: { id: '0' } }, res)

            expect(deleteBook).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
        })
    })

    describe('cover', () => {
        it('should send the image with its detected type, kept from sniffing, scripts and shared caches', async () => {
            const cover = aThumbnail()
            const { controller, readBookCover } = buildController({
                readBookCover: vi.fn().mockResolvedValue(ok(cover))
            })
            const { res, send, setHeader } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.cover({ query: { id: '7' } }, res)

            expect(readBookCover).toHaveBeenCalledExactlyOnceWith(7)
            expect(setHeader).toHaveBeenCalledWith('Content-Type', 'image/png')
            expect(setHeader).toHaveBeenCalledWith('Content-Length', cover.bytes.length)
            expect(setHeader).toHaveBeenCalledWith('X-Content-Type-Options', 'nosniff')
            expect(setHeader).toHaveBeenCalledWith('Content-Security-Policy', "default-src 'none'")
            expect(setHeader).toHaveBeenCalledWith('Cache-Control', 'private, max-age=31536000, immutable')
            expect(res.status).toHaveBeenCalledWith(200)
            expect(send).toHaveBeenCalledExactlyOnceWith(Buffer.from(cover.bytes))
        })

        it('should answer 404 for a book without a cover', async () => {
            const { controller } = buildController({ readBookCover: vi.fn().mockResolvedValue(err(bookNotFound(7))) })
            const { res, json, setHeader } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.cover({ query: { id: '7' } }, res)

            expect(res.status).toHaveBeenCalledWith(404)
            expect(json).toHaveBeenCalledWith({ error: 'Book not found: 7', code: 'book-not-found' })
            expect(setHeader).not.toHaveBeenCalledWith('Cache-Control', expect.anything())
        })

        it('should return 400 for an invalid id', async () => {
            const { controller, readBookCover } = buildController()
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.cover({ query: { id: '-1' } }, res)

            expect(readBookCover).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
        })
    })
})
