import { describe, expect, it } from 'vitest'
import { addQuote } from '@/src/core/usecases/quotes/add-quote'
import { invalidQuote } from '@/src/core/domain/quote/quote-errors'
import { err, ok } from '@/src/core/shared/result'
import { aQuote, inMemoryQuoteRepository } from '@/__tests__/fakes/in-memory-quote-repository'
import { fixedClock } from '@/__tests__/fakes/fixed-clock'

const NOW = new Date('2026-12-22T15:00:00.000Z')
const ritchie = aQuote({ id: 1 })
const torvaldsInput = { text: ' Talk is cheap. Show me the code. ', author: 'Linus Torvalds' }

describe('addQuote', () => {
    it('should save the quote with the date of the clock, and return it with its id', async () => {
        const quoteRepository = inMemoryQuoteRepository([ritchie])

        const result = await addQuote({ quoteRepository, clock: fixedClock(NOW) })(torvaldsInput)

        const torvalds = {
            id: 2,
            text: 'Talk is cheap. Show me the code.',
            author: 'Linus Torvalds',
            source: null,
            year: null,
            tags: null,
            themes: [],
            createdAt: NOW
        }
        expect(result).toEqual(ok(torvalds))
        expect(await quoteRepository.findAll()).toEqual([ritchie, torvalds])
    })

    it('should return the error of an invalid quote, without saving it', async () => {
        const quoteRepository = inMemoryQuoteRepository([ritchie])

        const result = await addQuote({ quoteRepository, clock: fixedClock(NOW) })({ ...torvaldsInput, author: '  ' })

        expect(result).toEqual(err(invalidQuote("L'auteur est obligatoire")))
        expect(await quoteRepository.findAll()).toEqual([ritchie])
    })
})
