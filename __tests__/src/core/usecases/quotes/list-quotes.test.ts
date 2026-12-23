import { describe, expect, it } from 'vitest'
import { listQuotes } from '@/src/core/usecases/quotes/list-quotes'
import { aQuote, inMemoryQuoteRepository } from '@/__tests__/fakes/in-memory-quote-repository'

describe('listQuotes', () => {
    it('should return every quote of the repository, in its order', async () => {
        const ritchie = aQuote({ id: 1 })
        const torvalds = aQuote({ id: 2, text: 'Talk is cheap. Show me the code.', author: 'Linus Torvalds' })
        const quoteRepository = inMemoryQuoteRepository([ritchie, torvalds])

        expect(await listQuotes({ quoteRepository })()).toEqual([ritchie, torvalds])
    })

    it('should return an empty list when there is no quote', async () => {
        expect(await listQuotes({ quoteRepository: inMemoryQuoteRepository() })()).toEqual([])
    })
})
