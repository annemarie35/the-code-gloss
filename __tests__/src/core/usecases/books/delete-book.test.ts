import { describe, expect, it } from 'vitest'
import { deleteBook } from '@/src/core/usecases/books/delete-book'
import { aBook, inMemoryBookRepository } from '@/__tests__/fakes/in-memory-book-repository'
import { aThumbnail } from '@/__tests__/fakes/in-memory-food-repository'

const COVER = aThumbnail()

describe('deleteBook', () => {
    it('should delete the book and its cover', async () => {
        const bookRepository = inMemoryBookRepository([aBook({ id: 1 }), aBook({ id: 2 })], { 1: COVER })

        await deleteBook({ bookRepository })(1)

        expect(await bookRepository.findAll()).toEqual([aBook({ id: 2 })])
        expect(bookRepository.covers.has(1)).toBe(false)
    })
})
