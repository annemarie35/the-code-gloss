import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addBook, deleteBook, listBooks, lookUpBook, NewBookRequest, updateBook } from '@/src/client/api/books-api'
import { toBookDto } from '@/src/adapters/presenters/book-presenter'
import { aBook } from '@/__tests__/fakes/in-memory-book-repository'
import { someBookMetadata } from '@/__tests__/fakes/fake-book-metadata-provider'

const BOOK = toBookDto(aBook({ id: 4 }))
const REQUEST: NewBookRequest = {
    isbn: '9780321125217',
    title: 'Domain-Driven Design',
    subtitle: null,
    authors: 'Eric Evans',
    publisher: null,
    publishedYear: 2003,
    pageCount: null,
    note: null,
    tags: null,
    themes: ['DDD'],
    coverUrl: null
}

const mockApiAnswer = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) })
}

describe('Books API client', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('lookUpBook', () => {
        it('should get the data of the ISBN, encoded in the address', async () => {
            mockApiAnswer(200, { message: 'Found: Domain-Driven Design', book: someBookMetadata() })

            expect(await lookUpBook(' 978 0 321 ')).toEqual({
                book: someBookMetadata(),
                message: 'Found: Domain-Driven Design',
                error: null
            })
            expect(fetch).toHaveBeenCalledWith(
                '/api/books/isbn/978%200%20321',
                expect.objectContaining({ method: 'GET' })
            )
        })

        it('should give the message of the api, which leaves manual entry open', async () => {
            const error = 'Open Library does not know the ISBN 9780321125217: fill in the book yourself'
            mockApiAnswer(404, { error, code: 'book-metadata-not-found' })

            expect(await lookUpBook('9780321125217')).toEqual({ book: null, error })
        })

        it('should give a generic message for a network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await lookUpBook('9780321125217')).toEqual({
                book: null,
                error: 'The lookup failed: fill in the book yourself'
            })
        })
    })

    describe('listBooks', () => {
        it('should get the books', async () => {
            mockApiAnswer(200, { message: 'Your books', books: [BOOK] })

            expect(await listBooks()).toEqual({ books: [BOOK], error: null })
            expect(fetch).toHaveBeenCalledWith('/api/books', expect.objectContaining({ method: 'GET' }))
        })

        it('should give a generic message for an error without a code', async () => {
            mockApiAnswer(500, { error: 'Internal error' })

            expect(await listBooks()).toEqual({ books: [], error: 'The books could not be loaded' })
        })
    })

    describe('addBook', () => {
        it('should post the book as JSON and give the saved one', async () => {
            mockApiAnswer(201, { message: 'Book added', book: BOOK })

            expect(await addBook(REQUEST)).toEqual({ book: BOOK, error: null })
            expect(fetch).toHaveBeenCalledWith(
                '/api/books',
                expect.objectContaining({ method: 'POST', body: JSON.stringify(REQUEST) })
            )
        })

        it('should give the message of the api for a duplicate', async () => {
            const error = 'A book with the ISBN 9780321125217 already exists'
            mockApiAnswer(409, { error, code: 'duplicate-isbn' })

            expect(await addBook(REQUEST)).toEqual({ book: null, error })
        })
    })

    describe('updateBook', () => {
        it('should put the book at its address', async () => {
            mockApiAnswer(200, { message: 'Book updated', book: BOOK })
            const update = { ...REQUEST, removeCover: true }

            expect(await updateBook(4, update)).toEqual({ book: BOOK, error: null })
            expect(fetch).toHaveBeenCalledWith(
                '/api/books/4',
                expect.objectContaining({ method: 'PUT', body: JSON.stringify(update) })
            )
        })

        it('should give a generic message for a network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await updateBook(4, { ...REQUEST, removeCover: false })).toEqual({
                book: null,
                error: 'The book could not be updated'
            })
        })
    })

    describe('deleteBook', () => {
        it('should delete the book at its address', async () => {
            mockApiAnswer(200, { message: 'Book deleted' })

            expect(await deleteBook(4)).toEqual({ error: null })
            expect(fetch).toHaveBeenCalledWith('/api/books/4', expect.objectContaining({ method: 'DELETE' }))
        })

        it('should give a generic message for an error without a code', async () => {
            mockApiAnswer(500, { error: 'Internal error' })

            expect(await deleteBook(4)).toEqual({ error: 'The book could not be deleted' })
        })
    })
})
