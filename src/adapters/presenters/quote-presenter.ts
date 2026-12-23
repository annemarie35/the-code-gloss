import { Quote } from '@/src/core/domain/quote/Quote'

export type QuoteDto = {
    id: number
    text: string
    author: string
    source: string | null
    year: number | null
    createdAt: string
}

export const toQuoteDto = (quote: Quote): QuoteDto => ({
    id: quote.id,
    text: quote.text,
    author: quote.author,
    source: quote.source,
    year: quote.year,
    createdAt: quote.createdAt.toISOString()
})
