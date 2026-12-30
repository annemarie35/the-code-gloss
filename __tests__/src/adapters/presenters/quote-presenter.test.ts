import { describe, expect, it } from 'vitest'
import { toQuoteDto } from '@/src/adapters/presenters/quote-presenter'
import { aQuote } from '@/__tests__/fakes/in-memory-quote-repository'

describe('toQuoteDto', () => {
    it('should expose the fields of the quote, with the creation date as an ISO string', () => {
        expect(toQuoteDto(aQuote({ id: 3 }))).toStrictEqual({
            id: 3,
            text: "Le seul moyen d'apprendre un nouveau langage de programmation est d'écrire des programmes avec.",
            author: 'Dennis Ritchie, créateur du langage C',
            source: 'The C Programming Language',
            year: 1978,
            tags: 'C, Langage',
            themes: ['COMPUTER_SCIENCE'],
            createdAt: '2026-12-22T10:00:00.000Z'
        })
    })

    it('should keep a missing source, year and tags null, and no themes empty', () => {
        expect(toQuoteDto(aQuote({ source: null, year: null, tags: null, themes: [] }))).toMatchObject({
            source: null,
            year: null,
            tags: null,
            themes: []
        })
    })
})
