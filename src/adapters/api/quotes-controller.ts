import type { NextApiRequest, NextApiResponse } from 'next'
import * as z from 'zod/v4'
import { QuoteInput } from '@/src/core/domain/quote/NewQuote'
import { Quote } from '@/src/core/domain/quote/Quote'
import { QuoteError } from '@/src/core/domain/quote/quote-errors'
import { Result } from '@/src/core/shared/result'
import { toQuoteDto } from '@/src/adapters/presenters/quote-presenter'
import { orInternalError } from '@/src/adapters/api/or-internal-error'
import { parseBody } from '@/src/adapters/api/parse-body'
import { parseId } from '@/src/adapters/api/parse-id'
import { quoteErrorStatus } from '@/src/adapters/api/quote-error-status'

type Deps = {
    listQuotes: () => Promise<Quote[]>
    addQuote: (input: QuoteInput) => Promise<Result<Quote, QuoteError>>
    deleteQuote: (id: number) => Promise<void>
}

const LOG_PREFIX = '[code-gloss quotes-controller]'

const quoteSchema = z.object({
    text: z.string().nullish(),
    author: z.string().nullish(),
    source: z.string().nullish(),
    year: z.number().nullish(),
    tags: z.string().nullish(),
    themes: z.array(z.string()).nullish()
})

export const quotesController = ({ listQuotes, addQuote, deleteQuote }: Deps) => ({
    list: (_req: NextApiRequest, res: NextApiResponse) =>
        orInternalError(res, LOG_PREFIX, async () => {
            const quotes = await listQuotes()
            return res.status(200).json({ message: 'Voici vos citations', quotes: quotes.map(toQuoteDto) })
        }),

    add: (req: NextApiRequest, res: NextApiResponse) => {
        const input = parseBody(quoteSchema, req.body)
        if (!input.ok) return res.status(400).json({ error: input.error.message, code: input.error.kind })
        return orInternalError(res, LOG_PREFIX, async () => {
            const result = await addQuote(input.value)
            if (!result.ok) {
                return res
                    .status(quoteErrorStatus[result.error.kind])
                    .json({ error: result.error.message, code: result.error.kind })
            }
            return res.status(201).json({ message: 'Citation ajoutée avec succès', quote: toQuoteDto(result.value) })
        })
    },

    delete: (req: NextApiRequest, res: NextApiResponse) => {
        const id = parseId(req.query.id)
        if (id === null) {
            return res.status(400).json({ error: 'Identifiant de citation invalide', code: 'invalid-request' })
        }
        return orInternalError(res, LOG_PREFIX, async () => {
            await deleteQuote(id)
            return res.status(200).json({ message: 'Citation supprimée avec succès' })
        })
    }
})
