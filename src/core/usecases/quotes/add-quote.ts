import { createQuote, QuoteInput } from '@/src/core/domain/quote/NewQuote'
import { Quote } from '@/src/core/domain/quote/Quote'
import { InvalidQuote } from '@/src/core/domain/quote/quote-errors'
import { Clock } from '@/src/core/ports/clock'
import { QuoteRepository } from '@/src/core/ports/quote-repository'
import { ok, Result } from '@/src/core/shared/result'

type Deps = { quoteRepository: QuoteRepository; clock: Clock }

export const addQuote =
    ({ quoteRepository, clock }: Deps) =>
    async (input: QuoteInput): Promise<Result<Quote, InvalidQuote>> => {
        const created = createQuote(input, clock.now())
        if (!created.ok) return created

        return ok(await quoteRepository.save(created.value))
    }
