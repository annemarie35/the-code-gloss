import { describe, expect, it, vi } from 'vitest'
import { generateRevisionSheet } from '@/src/client/api/revision-sheets-api'

const SHEET = 'Définition en une phrase\nDDD modélise le logiciel au plus près du métier.'
const FALLBACK = 'Une erreur est survenue en générant la fiche de révision'

const mockFetchOk = (body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) })
}
const mockApiError = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status, json: () => Promise.resolve(body) })
}

describe('Revision sheets API client', () => {
    it('should post the language to the route of the glose and return the sheet', async () => {
        mockFetchOk({ revisionSheet: SHEET })

        expect(await generateRevisionSheet(7, 'en')).toEqual({ revisionSheet: SHEET, error: null })
        expect(fetch).toHaveBeenCalledWith(
            '/api/gloses/7/revision-sheet',
            expect.objectContaining({ method: 'POST', body: JSON.stringify({ language: 'en' }) })
        )
    })

    it.each([
        [400, 'La langue de la fiche doit être fr ou en', 'invalid-language'],
        [400, 'Identifiant de glose invalide', 'invalid-request'],
        [404, 'Glose introuvable : 7', 'glose-not-found'],
        [403, 'Le site est en lecture seule pour le moment', 'read-only'],
        [429, 'Trop de fiches de révision, réessaie dans une minute', 'too-many-revision-sheets'],
        [502, "L'assistant ne peut pas répondre pour le moment", 'assistant-unavailable']
    ])('should return the message and the code of the api for a %i %s', async (status, error, code) => {
        mockApiError(status, { error, code })

        expect(await generateRevisionSheet(7, 'fr')).toEqual({ revisionSheet: null, error, code })
    })

    it.each([
        ['a refused origin', 403, { error: 'Forbidden' }],
        ['a generic server error', 500, { error: 'Erreur interne' }]
    ])('should return the fallback message, without code, for %s', async (_label, status, body) => {
        mockApiError(status, body)

        expect(await generateRevisionSheet(7, 'fr')).toEqual({ revisionSheet: null, error: FALLBACK })
    })

    it('should return the fallback message on network error', async () => {
        global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

        expect(await generateRevisionSheet(7, 'fr')).toEqual({ revisionSheet: null, error: FALLBACK })
    })
})
