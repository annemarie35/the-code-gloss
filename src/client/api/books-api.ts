import { httpRequest, messageOf } from '@/src/client/api/http-client'
import type { BookDto } from '@/src/adapters/presenters/book-presenter'
import type { BookMetadata } from '@/src/core/domain/book/BookMetadata'

const BOOKS_API_URL = '/api/books'

export async function lookUpBook(isbn: string): Promise<BookLookupResponse> {
    const result = await httpRequest<{ message: string; book: BookMetadata }>(
        `${BOOKS_API_URL}/isbn/${encodeURIComponent(isbn.trim())}`,
        { method: 'GET' }
    )
    if (!result.ok) {
        return { book: null, error: messageOf(result.error, 'The lookup failed: fill in the book yourself') }
    }
    return { book: result.value.book, message: result.value.message, error: null }
}

export async function listBooks(): Promise<BookListResponse> {
    const result = await httpRequest<{ books: BookDto[] }>(BOOKS_API_URL, { method: 'GET' })
    if (!result.ok) return { books: [], error: messageOf(result.error, 'The books could not be loaded') }
    return { books: result.value.books, error: null }
}

export async function addBook(input: NewBookRequest): Promise<BookResponse> {
    const result = await httpRequest<{ book: BookDto }>(BOOKS_API_URL, { method: 'POST', body: JSON.stringify(input) })
    if (!result.ok) return { book: null, error: messageOf(result.error, 'The book could not be added') }
    return { book: result.value.book, error: null }
}

export async function updateBook(id: number, input: BookUpdateRequest): Promise<BookResponse> {
    const result = await httpRequest<{ book: BookDto }>(`${BOOKS_API_URL}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(input)
    })
    if (!result.ok) return { book: null, error: messageOf(result.error, 'The book could not be updated') }
    return { book: result.value.book, error: null }
}

export async function deleteBook(id: number): Promise<DeleteBookResponse> {
    const result = await httpRequest(`${BOOKS_API_URL}/${id}`, { method: 'DELETE' })
    if (!result.ok) return { error: messageOf(result.error, 'The book could not be deleted') }
    return { error: null }
}

export type BookLookupResponse = { book: BookMetadata; message: string; error: null } | { book: null; error: string }
export type BookListResponse = { books: BookDto[]; error: string | null }
export type NewBookRequest = {
    isbn: string
    title: string
    subtitle: string | null
    authors: string | null
    publisher: string | null
    publishedYear: number | null
    pageCount: number | null
    note: string | null
    tags: string | null
    themes: string[]
    coverUrl: string | null
}
export type BookUpdateRequest = NewBookRequest & { removeCover: boolean }
export type BookResponse = { book: BookDto; error: null } | { book: null; error: string }
export type DeleteBookResponse = { error: string | null }
