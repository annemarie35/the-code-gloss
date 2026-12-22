import { Quote } from '@/src/core/domain/quote/Quote'
import { QuoteRepository } from '@/src/core/ports/quote-repository'

type Deps = { quoteRepository: QuoteRepository }

export const listQuotes =
    ({ quoteRepository }: Deps) =>
    async (): Promise<Quote[]> =>
        quoteRepository.findAll()
