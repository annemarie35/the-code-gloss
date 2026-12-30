import { Quote } from '@/src/core/domain/quote/Quote'
import { Theme } from '@/src/core/domain/theme/Theme'

export type QuoteDto = {
    id: number
    text: string
    author: string
    source: string | null
    year: number | null
    tags: string | null
    themes: Theme[]
    createdAt: string
}

export const toQuoteDto = (quote: Quote): QuoteDto => ({
    id: quote.id,
    text: quote.text,
    author: quote.author,
    source: quote.source,
    year: quote.year,
    tags: quote.tags,
    themes: quote.themes,
    createdAt: quote.createdAt.toISOString()
})
