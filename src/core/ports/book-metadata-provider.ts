import { BookMetadata } from '@/src/core/domain/book/BookMetadata'
import { BookMetadataError } from '@/src/core/domain/book/book-errors'
import { Result } from '@/src/core/shared/result'

export interface BookMetadataProvider {
    findByIsbn(isbn13: string): Promise<Result<BookMetadata, BookMetadataError>>
}
