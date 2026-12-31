import { describe, expect, it } from 'vitest'
import { listBooks } from '@/src/core/usecases/books/list-books'
import { aBook, inMemoryBookRepository } from '@/__tests__/fakes/in-memory-book-repository'
import { aThumbnail } from '@/__tests__/fakes/in-memory-food-repository'

const COVER = aThumbnail()

describe('listBooks', () => {
    it('should list the books, saying which ones have a cover', async () => {
        const bookRepository = inMemoryBookRepository([aBook({ id: 1 }), aBook({ id: 2 })], { 2: COVER })

        expect(await listBooks({ bookRepository })()).toEqual([aBook({ id: 1 }), aBook({ id: 2, hasCover: true })])
    })
})
