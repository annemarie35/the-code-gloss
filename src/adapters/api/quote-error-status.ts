import { QuoteError } from '@/src/core/domain/quote/quote-errors'

export const quoteErrorStatus = {
    'invalid-quote': 400
} as const satisfies Record<QuoteError['kind'], number>
