import { describe, expect, it, vi } from 'vitest'
import { askGloses } from '@/src/client/api/ask-api'

const ANSWER = 'Your glose "Strangler fig" says to replace legacy code piece by piece.'
const FALLBACK = 'Une erreur est survenue en posant la question'

const mockFetchOk = (body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) })
}
const mockApiError = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status, json: () => Promise.resolve(body) })
}

describe('Ask API client', () => {
    it('should post the question and return the answer', async () => {
        mockFetchOk({ answer: ANSWER })

        expect(await askGloses('What about legacy code?')).toEqual({ answer: ANSWER, error: null })
        expect(fetch).toHaveBeenCalledWith(
            '/api/ask',
            expect.objectContaining({ method: 'POST', body: JSON.stringify({ question: 'What about legacy code?' }) })
        )
    })

    it.each([
        [400, 'La question ne doit pas dépasser 500 caractères', 'invalid-question'],
        [502, "L'assistant ne peut pas répondre pour le moment", 'assistant-unavailable'],
        [400, 'Le champ question est obligatoire', 'invalid-request'],
        [429, 'Trop de questions, réessaie dans une minute', 'too-many-questions']
    ])('should return the message and the code of the api for a %i %s', async (status, error, code) => {
        mockApiError(status, { error, code })

        expect(await askGloses('What about TDD?')).toEqual({ answer: null, error, code })
    })

    // Only the errors of the question box have a code: the others (origin guard, 500) are not for the user
    it.each([
        ['a refused origin', 403, { error: 'Forbidden' }],
        ['a generic server error', 500, { error: 'Erreur interne' }]
    ])('should return the fallback message, without code, for %s', async (_label, status, body) => {
        mockApiError(status, body)

        expect(await askGloses('What about TDD?')).toEqual({ answer: null, error: FALLBACK })
    })

    it('should return the fallback message on network error', async () => {
        global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

        expect(await askGloses('What about TDD?')).toEqual({ answer: null, error: FALLBACK })
    })
})
