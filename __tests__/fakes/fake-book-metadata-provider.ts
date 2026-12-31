import { BookMetadata } from '@/src/core/domain/book/BookMetadata'
import { bookMetadataNotFound, BookMetadataError } from '@/src/core/domain/book/book-errors'
import { BookMetadataProvider } from '@/src/core/ports/book-metadata-provider'
import { err, ok } from '@/src/core/shared/result'

export const fakeBookMetadataProvider = (
    booksByIsbn: Record<string, BookMetadata | BookMetadataError> = {}
): BookMetadataProvider & { requestedIsbns: string[] } => {
    const requestedIsbns: string[] = []
    return {
        requestedIsbns,
        async findByIsbn(isbn13) {
            requestedIsbns.push(isbn13)
            const found = booksByIsbn[isbn13]
            if (found === undefined) return err(bookMetadataNotFound(isbn13))
            return 'kind' in found ? err(found) : ok(found)
        }
    }
}

export const someBookMetadata = (overrides: Partial<BookMetadata> = {}): BookMetadata => ({
    isbn: '9780321125217',
    title: 'Domain-Driven Design',
    subtitle: 'Tackling Complexity in the Heart of Software',
    authors: 'Eric Evans',
    publisher: 'Addison-Wesley',
    publishedYear: 2003,
    pageCount: 529,
    coverUrl: 'https://covers.openlibrary.org/b/id/240727-M.jpg',
    ...overrides
})
