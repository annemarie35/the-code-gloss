import type { NextApiRequest, NextApiResponse } from 'next'
import { QuestionError } from '@/src/core/domain/question/question-errors'
import { Result } from '@/src/core/shared/result'
import { questionErrorStatus } from '@/src/adapters/api/question-error-status'
import { orInternalError } from '@/src/adapters/api/or-internal-error'

type Deps = {
    askGloses: (question: string) => Promise<Result<string, QuestionError>>
}

const LOG_PREFIX = '[code-gloss ask-controller]'

export const askController = ({ askGloses }: Deps) => ({
    ask: (req: NextApiRequest, res: NextApiResponse) => {
        const question = parseAskInput(req.body)
        if (question === null) {
            return res.status(400).json({ error: 'Le champ question est obligatoire', code: 'invalid-request' })
        }
        return orInternalError(res, LOG_PREFIX, async () => {
            const result = await askGloses(question)
            if (!result.ok) return questionError(res, result.error)
            return res.status(200).json({ answer: result.value })
        })
    }
})

const questionError = (res: NextApiResponse, error: QuestionError) => {
    if (error.kind === 'assistant-unavailable') console.warn(`${LOG_PREFIX} ${error.message} (${error.reason})`)
    return res.status(questionErrorStatus[error.kind]).json({ error: error.message, code: error.kind })
}

const parseAskInput = (body: unknown): string | null => {
    let data: unknown = body
    if (typeof body === 'string') {
        try {
            data = JSON.parse(body)
        } catch {
            return null
        }
    }
    if (typeof data !== 'object' || data === null) return null
    const { question } = data as { question?: unknown }
    return typeof question === 'string' ? question : null
}
