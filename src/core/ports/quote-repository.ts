import { NewQuote } from '@/src/core/domain/quote/NewQuote'
import { Quote } from '@/src/core/domain/quote/Quote'

export interface QuoteRepository {
    findAll(): Promise<Quote[]>
    save(quote: NewQuote): Promise<Quote>
    delete(id: number): Promise<void>
}
