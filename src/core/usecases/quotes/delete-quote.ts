import { QuoteRepository } from '@/src/core/ports/quote-repository'

type Deps = { quoteRepository: QuoteRepository }

export const deleteQuote =
    ({ quoteRepository }: Deps) =>
    async (id: number): Promise<void> => {
        await quoteRepository.delete(id)
    }
