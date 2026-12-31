import { afterEach, describe, expect, it, vi } from 'vitest'
import {
    addBookAction,
    bookRequestOf,
    INITIAL_BOOK_FORM_STATE,
    updateBookAction
} from '@/src/components/book-form-action'
import { toBookDto } from '@/src/adapters/presenters/book-presenter'
import { aBook } from '@/__tests__/fakes/in-memory-book-repository'

const BOOK = toBookDto(aBook({ id: 4 }))

const formDataOf = (entries: [string, string][]) => {
    const formData = new FormData()
    entries.forEach(([name, value]) => formData.append(name, value))
    return formData
}

const FILLED: [string, string][] = [
    ['isbn', ' 978-0-321-12521-7 '],
    ['title', 'Domain-Driven Design'],
    ['subtitle', ''],
    ['authors', 'Eric Evans'],
    ['publisher', ''],
    ['publishedYear', '2003'],
    ['pageCount', ''],
    ['note', ''],
    ['tags', ''],
    ['themes', 'DDD'],
    ['themes', 'DESIGN'],
    ['coverUrl', '']
]

const answer = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) })
}

describe('book form actions', () => {
    afterEach(() => {
        vi.restoreAllMocks()
    })

    it('should turn the form into a request, the empty fields into null and the numbers into numbers', () => {
        expect(bookRequestOf(formDataOf(FILLED))).toEqual({
            isbn: '978-0-321-12521-7',
            title: 'Domain-Driven Design',
            subtitle: null,
            authors: 'Eric Evans',
            publisher: null,
            publishedYear: 2003,
            pageCount: null,
            note: null,
            tags: null,
            themes: ['DDD', 'DESIGN'],
            coverUrl: null
        })
    })

    it('should give the saved book', async () => {
        answer(201, { message: 'Book added', book: BOOK })

        expect(await addBookAction(INITIAL_BOOK_FORM_STATE, formDataOf(FILLED))).toEqual({
            error: null,
            refused: null,
            saved: BOOK
        })
    })

    it('should keep the refused request and give the reason', async () => {
        const error = 'A book with the ISBN 9780321125217 already exists'
        answer(409, { error, code: 'duplicate-isbn' })

        expect(await addBookAction(INITIAL_BOOK_FORM_STATE, formDataOf(FILLED))).toEqual({
            error,
            refused: bookRequestOf(formDataOf(FILLED)),
            saved: null
        })
    })

    it('should update the book of the id, with the removal of its cover', async () => {
        answer(200, { message: 'Book updated', book: BOOK })

        const state = await updateBookAction(
            INITIAL_BOOK_FORM_STATE,
            formDataOf([...FILLED, ['id', '4'], ['removeCover', 'on']])
        )

        expect(state.saved).toEqual(BOOK)
        expect(fetch).toHaveBeenCalledWith(
            '/api/books/4',
            expect.objectContaining({
                method: 'PUT',
                body: JSON.stringify({ ...bookRequestOf(formDataOf(FILLED)), removeCover: true })
            })
        )
    })
})
