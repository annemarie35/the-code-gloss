import { Book } from '@/src/core/domain/book/Book'
import { Theme } from '@/src/core/domain/theme/Theme'

export type BookDto = {
    id: number
    isbn: string
    title: string
    subtitle: string | null
    authors: string | null
    publisher: string | null
    publishedYear: number | null
    pageCount: number | null
    note: string | null
    tags: string | null
    themes: Theme[]
    coverUrl: string | null
    createdAt: string
    updatedAt: string
}

export const toBookDto = (book: Book): BookDto => ({
    id: book.id,
    isbn: book.isbn,
    title: book.title,
    subtitle: book.subtitle,
    authors: book.authors,
    publisher: book.publisher,
    publishedYear: book.publishedYear,
    pageCount: book.pageCount,
    note: book.note,
    tags: book.tags,
    themes: book.themes,
    coverUrl: book.hasCover ? `/api/books/${book.id}/cover?v=${book.updatedAt.getTime()}` : null,
    createdAt: book.createdAt.toISOString(),
    updatedAt: book.updatedAt.toISOString()
})
