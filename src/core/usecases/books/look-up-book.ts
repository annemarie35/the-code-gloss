import { BookMetadata } from '@/src/core/domain/book/BookMetadata'
import { BookMetadataError, InvalidIsbn } from '@/src/core/domain/book/book-errors'
import { normalizeIsbn } from '@/src/core/domain/book/isbn'
import { BookMetadataProvider } from '@/src/core/ports/book-metadata-provider'
import { Result } from '@/src/core/shared/result'

type Deps = { bookMetadataProvider: BookMetadataProvider }

export const lookUpBook =
    ({ bookMetadataProvider }: Deps) =>
    async (isbn: string): Promise<Result<BookMetadata, InvalidIsbn | BookMetadataError>> => {
        const isbn13 = normalizeIsbn(isbn)
        if (!isbn13.ok) return isbn13
        return bookMetadataProvider.findByIsbn(isbn13.value)
    }
