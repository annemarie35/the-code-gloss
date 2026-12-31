import { addBook, BookUpdateRequest, NewBookRequest, updateBook } from '@/src/client/api/books-api'
import type { BookDto } from '@/src/adapters/presenters/book-presenter'

export type BookFormState = {
    error: string | null
    refused: NewBookRequest | BookUpdateRequest | null
    saved: BookDto | null
}

export const INITIAL_BOOK_FORM_STATE: BookFormState = { error: null, refused: null, saved: null }

const textOf = (formData: FormData, name: string) => String(formData.get(name) ?? '').trim()

const optionalTextOf = (formData: FormData, name: string) => textOf(formData, name) || null

const wholeNumberOf = (formData: FormData, name: string) => {
    const text = textOf(formData, name)
    return /^\d+$/.test(text) ? Number(text) : null
}

export const bookRequestOf = (formData: FormData): NewBookRequest => ({
    isbn: textOf(formData, 'isbn'),
    title: textOf(formData, 'title'),
    subtitle: optionalTextOf(formData, 'subtitle'),
    authors: optionalTextOf(formData, 'authors'),
    publisher: optionalTextOf(formData, 'publisher'),
    publishedYear: wholeNumberOf(formData, 'publishedYear'),
    pageCount: wholeNumberOf(formData, 'pageCount'),
    note: optionalTextOf(formData, 'note'),
    tags: optionalTextOf(formData, 'tags'),
    themes: formData.getAll('themes').map(String),
    coverUrl: optionalTextOf(formData, 'coverUrl')
})

export async function addBookAction(_previousState: BookFormState, formData: FormData): Promise<BookFormState> {
    const request = bookRequestOf(formData)
    const response = await addBook(request)
    if (response.book === null) return { error: response.error, refused: request, saved: null }
    return { error: null, refused: null, saved: response.book }
}

export async function updateBookAction(_previousState: BookFormState, formData: FormData): Promise<BookFormState> {
    const request: BookUpdateRequest = { ...bookRequestOf(formData), removeCover: formData.get('removeCover') === 'on' }
    const response = await updateBook(Number(formData.get('id')), request)
    if (response.book === null) return { error: response.error, refused: request, saved: null }
    return { error: null, refused: null, saved: response.book }
}
