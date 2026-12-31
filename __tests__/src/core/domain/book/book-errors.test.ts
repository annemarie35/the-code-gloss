import { describe, expect, it } from 'vitest'
import {
    bookMetadataNotFound,
    bookMetadataUnavailable,
    bookNotFound,
    coverUnavailable,
    duplicateIsbn,
    invalidBook,
    invalidCover,
    invalidIsbn
} from '@/src/core/domain/book/book-errors'

describe('book errors', () => {
    it('should build an invalid book error with its message', () => {
        expect(invalidBook('The title is required')).toEqual({ kind: 'invalid-book', message: 'The title is required' })
    })

    it('should build an invalid ISBN error with its message', () => {
        expect(invalidIsbn('The check digit of the ISBN is wrong')).toEqual({
            kind: 'invalid-isbn',
            message: 'The check digit of the ISBN is wrong'
        })
    })

    it('should build a not found error naming the id', () => {
        expect(bookNotFound(12)).toEqual({ kind: 'book-not-found', message: 'Book not found: 12', id: 12 })
    })

    it('should build a duplicate error naming the ISBN', () => {
        expect(duplicateIsbn('9780321125217')).toEqual({
            kind: 'duplicate-isbn',
            message: 'A book with the ISBN 9780321125217 already exists',
            isbn: '9780321125217'
        })
    })

    it('should build a metadata not found error that leaves manual entry open', () => {
        expect(bookMetadataNotFound('9780321125217')).toEqual({
            kind: 'book-metadata-not-found',
            message: 'Open Library does not know the ISBN 9780321125217: fill in the book yourself',
            isbn: '9780321125217'
        })
    })

    it('should build a metadata unavailable error that keeps its reason out of the message', () => {
        expect(bookMetadataUnavailable('9780321125217', 'HTTP 500')).toEqual({
            kind: 'book-metadata-unavailable',
            message: 'Open Library does not answer: fill in the book yourself',
            isbn: '9780321125217',
            reason: 'HTTP 500'
        })
    })

    it('should build an invalid cover error with its message', () => {
        expect(invalidCover('The cover is not an accepted image')).toEqual({
            kind: 'invalid-cover',
            message: 'The cover is not an accepted image'
        })
    })

    it('should build a cover unavailable error that keeps its reason out of the message', () => {
        expect(coverUnavailable('https://covers.openlibrary.org/b/id/1-M.jpg', 'HTTP 500')).toEqual({
            kind: 'cover-unavailable',
            message: 'Cover unavailable: https://covers.openlibrary.org/b/id/1-M.jpg',
            url: 'https://covers.openlibrary.org/b/id/1-M.jpg',
            reason: 'HTTP 500'
        })
    })
})
