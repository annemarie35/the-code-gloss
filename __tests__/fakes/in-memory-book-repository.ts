import { Book } from '@/src/core/domain/book/Book'
import { bookNotFound, duplicateIsbn } from '@/src/core/domain/book/book-errors'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { BookRepository } from '@/src/core/ports/book-repository'
import { err, ok } from '@/src/core/shared/result'

type StoredBook = Omit<Book, 'hasCover'>

export const inMemoryBookRepository = (
    initial: Book[] = [],
    initialCovers: Record<number, Thumbnail> = {}
): BookRepository & { covers: Map<number, Thumbnail> } => {
    let books: StoredBook[] = initial.map(({ hasCover: _hasCover, ...book }) => ({ ...book }))
    const covers = new Map(Object.entries(initialCovers).map(([id, cover]) => [Number(id), cover]))
    let nextId = books.reduce((max, book) => Math.max(max, book.id), 0) + 1
    const withCover = (book: StoredBook): Book => ({ ...book, hasCover: covers.has(book.id) })
    const isbnTaken = (isbn: string, exceptId?: number) =>
        books.some((book) => book.isbn === isbn && book.id !== exceptId)

    return {
        covers,
        async findAll() {
            return books.map(withCover)
        },
        async findById(id) {
            const book = books.find((candidate) => candidate.id === id)
            return book ? withCover(book) : null
        },
        async save(book, cover) {
            if (isbnTaken(book.isbn)) return err(duplicateIsbn(book.isbn))
            const saved = { ...book, id: nextId++ }
            books.push(saved)
            if (cover) covers.set(saved.id, cover)
            return ok(withCover(saved))
        },
        async update(id, revision, cover) {
            const index = books.findIndex((candidate) => candidate.id === id)
            if (index === -1) return err(bookNotFound(id))
            if (isbnTaken(revision.isbn, id)) return err(duplicateIsbn(revision.isbn))
            books[index] = { ...books[index], ...revision }
            if (cover.kind === 'remove') covers.delete(id)
            if (cover.kind === 'replace') covers.set(id, cover.cover)
            return ok(withCover(books[index]))
        },
        async delete(id) {
            books = books.filter((book) => book.id !== id)
            covers.delete(id)
        },
        async findCover(id) {
            return covers.get(id) ?? null
        }
    }
}

export const aBook = (overrides: Partial<Book> = {}): Book => ({
    id: 1,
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
    hasCover: false,
    createdAt: new Date('2026-12-30T10:00:00.000Z'),
    updatedAt: new Date('2026-12-30T10:00:00.000Z'),
    ...overrides
})
