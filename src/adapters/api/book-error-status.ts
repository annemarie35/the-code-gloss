import { BookError } from '@/src/core/domain/book/book-errors'

export const bookErrorStatus = {
    'invalid-book': 400,
    'invalid-isbn': 400,
    'invalid-cover': 400,
    'book-not-found': 404,
    'book-metadata-not-found': 404,
    'duplicate-isbn': 409,
    'book-metadata-unavailable': 502,
    'cover-unavailable': 502
} as const satisfies Record<BookError['kind'], number>
