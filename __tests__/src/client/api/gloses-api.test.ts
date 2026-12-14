import { describe, expect, it, vi } from 'vitest'
import { addGlose, listGloses } from '@/src/client/api/gloses-api'

const input = { title: 'TDD', description: 'Write a failing test first.', tags: 'tests', themes: ['CRAFT'] }
const glose = {
    id: 5,
    title: 'TDD',
    description: 'Write a failing test first.',
    tags: 'tests',
    themes: ['CRAFT'],
    createdAt: '2026-12-03T10:00:00.000Z',
    introductionYear: 2002
}
const GENERIC_ERROR = "Une erreur est survenue dans l'ajout d'un nouveau terme"

const mockFetchOk = (body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) })
}
const mockApiError = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status, json: () => Promise.resolve(body) })
}

describe('Gloses API client', () => {
    describe('listGloses', () => {
        const LIST_ERROR = 'Une erreur est survenue en récupérant la liste des gloses'

        it('should get the gloses from the relative url', async () => {
            mockFetchOk({ message: 'Voici vos gloses', gloses: [glose] })

            expect(await listGloses()).toEqual({ gloses: [glose], error: null })
            expect(fetch).toHaveBeenCalledWith('/api/gloses', expect.objectContaining({ method: 'GET' }))
        })

        it('should return the message of the api for an error with a code', async () => {
            const error = 'Trop de lectures des gloses, réessaie dans une minute'
            mockApiError(429, { error, code: 'too-many-reads' })

            expect(await listGloses()).toEqual({ gloses: [], error })
        })

        it('should return a generic message for an error without a code', async () => {
            mockApiError(500, { error: 'Erreur interne' })

            expect(await listGloses()).toEqual({ gloses: [], error: LIST_ERROR })
        })

        it('should return a generic message on network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await listGloses()).toEqual({ gloses: [], error: LIST_ERROR })
        })
    })

    describe('addGlose', () => {
        it('should post the glose to the relative url and return the saved glose', async () => {
            mockFetchOk({ message: 'Glose ajoutée avec succès', glose })

            const response = await addGlose(input)

            expect(response).toEqual({ glose, error: null })
            expect(fetch).toHaveBeenCalledWith(
                '/api/gloses',
                expect.objectContaining({ method: 'POST', body: JSON.stringify(input) })
            )
        })

        it('should send the introduction year of the glose', async () => {
            mockFetchOk({ message: 'Glose ajoutée avec succès', glose })

            await addGlose({ ...input, introductionYear: 2002 })

            const [, init] = vi.mocked(fetch).mock.calls[0]
            expect(JSON.parse(String(init?.body))).toEqual({ ...input, introductionYear: 2002 })
        })

        it.each([
            ['an invalid glose', 400, 'Le titre est obligatoire', 'invalid-glose'],
            ['too many gloses', 429, 'Trop de gloses ajoutées, réessaie dans une minute', 'too-many-gloses']
        ])('should return the message of the api for %s', async (_label, status, error, code) => {
            mockApiError(status, { error, code })

            expect(await addGlose(input)).toEqual({ glose: null, error })
        })

        it.each([
            ['a generic server error', 500, { error: 'Erreur interne' }],
            ['another origin', 403, { error: 'Forbidden' }],
            ['an unreadable body', 502, '<html>Bad Gateway</html>']
        ])('should return a generic message for %s, which has no code', async (_label, status, body) => {
            mockApiError(status, body)

            expect(await addGlose(input)).toEqual({ glose: null, error: GENERIC_ERROR })
        })

        it('should return a generic message on network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await addGlose(input)).toEqual({ glose: null, error: GENERIC_ERROR })
        })
    })
})
