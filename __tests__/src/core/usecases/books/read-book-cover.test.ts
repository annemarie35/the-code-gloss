import { describe, expect, it } from 'vitest'
import { readBookCover } from '@/src/core/usecases/books/read-book-cover'
import { bookNotFound } from '@/src/core/domain/book/book-errors'
import { err, ok } from '@/src/core/shared/result'
import { aBook, inMemoryBookRepository } from '@/__tests__/fakes/in-memory-book-repository'
import { aThumbnail } from '@/__tests__/fakes/in-memory-food-repository'

const COVER = aThumbnail()

describe('readBookCover', () => {
    it('should read the cover of a book', async () => {
        const bookRepository = inMemoryBookRepository([aBook({ id: 1 })], { 1: COVER })

        expect(await readBookCover({ bookRepository })(1)).toEqual(ok(COVER))
    })

    it('should say when the book has no cover', async () => {
        const bookRepository = inMemoryBookRepository([aBook({ id: 1 })])

        expect(await readBookCover({ bookRepository })(1)).toEqual(err(bookNotFound(1)))
    })
})
