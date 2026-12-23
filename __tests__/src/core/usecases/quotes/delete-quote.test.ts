import { describe, expect, it } from 'vitest'
import { deleteQuote } from '@/src/core/usecases/quotes/delete-quote'
import { aQuote, inMemoryQuoteRepository } from '@/__tests__/fakes/in-memory-quote-repository'

describe('deleteQuote', () => {
    const ritchie = aQuote({ id: 1 })
    const torvalds = aQuote({ id: 2, author: 'Linus Torvalds' })

    it('should delete the quote with this id, and no other', async () => {
        const quoteRepository = inMemoryQuoteRepository([ritchie, torvalds])

        await deleteQuote({ quoteRepository })(1)

        expect(await quoteRepository.findAll()).toEqual([torvalds])
    })

    it('should change nothing when no quote has this id', async () => {
        const quoteRepository = inMemoryQuoteRepository([ritchie, torvalds])

        await deleteQuote({ quoteRepository })(3)

        expect(await quoteRepository.findAll()).toEqual([ritchie, torvalds])
    })
})
