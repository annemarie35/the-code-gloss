import { describe, expect, it } from 'vitest'
import { bookErrorStatus } from '@/src/adapters/api/book-error-status'

describe('bookErrorStatus', () => {
    it.each([
        ['invalid-book', 400],
        ['invalid-isbn', 400],
        ['invalid-cover', 400],
        ['book-not-found', 404],
        ['book-metadata-not-found', 404],
        ['duplicate-isbn', 409],
        ['book-metadata-unavailable', 502],
        ['cover-unavailable', 502]
    ] as const)('should answer %s with %i', (kind, status) => {
        expect(bookErrorStatus[kind]).toBe(status)
    })
})
