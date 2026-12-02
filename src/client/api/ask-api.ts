import { httpRequest } from '@/src/client/api/http-client'

const ASK_API_URL = '/api/ask'

export async function askGloses(question: string): Promise<AskResponse> {
    const result = await httpRequest<{ answer: string }>(ASK_API_URL, {
        method: 'POST',
        body: JSON.stringify({ question })
    })
    if (!result.ok) {
        const { error } = result
        if (error.kind === 'http' && error.code) return { answer: null, error: error.message, code: error.code }
        return { answer: null, error: 'Une erreur est survenue en posant la question' }
    }
    return { answer: result.value.answer, error: null }
}

export type AskResponse = { answer: string; error: null } | { answer: null; error: string; code?: string }
