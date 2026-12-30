import { Quote } from '@/src/core/domain/quote/Quote'
import { QuoteRepository } from '@/src/core/ports/quote-repository'

export const inMemoryQuoteRepository = (initial: Quote[] = []): QuoteRepository => {
    let quotes = initial.map((quote) => ({ ...quote }))
    let nextId = quotes.reduce((max, quote) => Math.max(max, quote.id), 0) + 1
    return {
        async findAll() {
            return quotes.map((quote) => ({ ...quote }))
        },
        async save(quote) {
            const saved = { ...quote, id: nextId++ }
            quotes.push(saved)
            return { ...saved }
        },
        async delete(id) {
            quotes = quotes.filter((quote) => quote.id !== id)
        }
    }
}

export const aQuote = (overrides: Partial<Quote> = {}): Quote => ({
    id: 1,
    text: "Le seul moyen d'apprendre un nouveau langage de programmation est d'écrire des programmes avec.",
    author: 'Dennis Ritchie, créateur du langage C',
    source: 'The C Programming Language',
    year: 1978,
    tags: 'C, Langage',
    themes: ['COMPUTER_SCIENCE'],
    createdAt: new Date('2026-12-22T10:00:00.000Z'),
    ...overrides
})
