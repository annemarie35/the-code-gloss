import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addQuote, deleteQuote, listQuotes } from '@/src/client/api/quotes-api'
import { toQuoteDto } from '@/src/adapters/presenters/quote-presenter'
import { aQuote } from '@/__tests__/fakes/in-memory-quote-repository'

const LIST_ERROR = 'Une erreur est survenue en récupérant la liste des citations'

const mockApiError = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status, json: () => Promise.resolve(body) })
}

describe('Quotes API client', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('listQuotes', () => {
        it('should get the quotes from the relative url', async () => {
            const quotes = [toQuoteDto(aQuote())]
            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                status: 200,
                json: () => Promise.resolve({ message: 'Voici vos citations', quotes })
            })

            expect(await listQuotes()).toEqual({ quotes, error: null })
            expect(fetch).toHaveBeenCalledWith('/api/quotes', expect.objectContaining({ method: 'GET' }))
        })

        it('should return the message of the api for an error with a code', async () => {
            const error = 'Trop de lectures des citations, réessaie dans une minute'
            mockApiError(429, { error, code: 'too-many-reads' })

            expect(await listQuotes()).toEqual({ quotes: [], error })
        })

        it('should return a generic message for an error without a code', async () => {
            mockApiError(500, { error: 'Erreur interne' })

            expect(await listQuotes()).toEqual({ quotes: [], error: LIST_ERROR })
        })

        it('should return a generic message on network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await listQuotes()).toEqual({ quotes: [], error: LIST_ERROR })
        })
    })

    describe('deleteQuote', () => {
        const DELETE_ERROR = "Une erreur est survenue dans la suppression d'une citation"

        it('should delete the quote with this id', async () => {
            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                status: 200,
                json: () => Promise.resolve({ message: 'Citation supprimée avec succès' })
            })

            expect(await deleteQuote(12)).toEqual({ error: null })
            expect(fetch).toHaveBeenCalledWith('/api/quotes?id=12', expect.objectContaining({ method: 'DELETE' }))
        })

        it('should return the message of the api for an error with a code', async () => {
            const error = 'Le site est en lecture seule pour le moment'
            mockApiError(403, { error, code: 'read-only' })

            expect(await deleteQuote(12)).toEqual({ error })
        })

        it('should return a generic message for an error without a code', async () => {
            mockApiError(403, { error: 'Forbidden' })

            expect(await deleteQuote(12)).toEqual({ error: DELETE_ERROR })
        })

        it('should return a generic message on network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await deleteQuote(12)).toEqual({ error: DELETE_ERROR })
        })
    })

    describe('addQuote', () => {
        const ADD_ERROR = "Une erreur est survenue dans l'ajout d'une citation"
        const input = {
            text: 'Talk is cheap. Show me the code.',
            author: 'Linus Torvalds',
            source: null,
            year: 2000,
            tags: 'Linux, Code',
            themes: ['CRAFT' as const]
        }

        it('should post the quote and return the saved one', async () => {
            const quote = toQuoteDto(aQuote())
            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                status: 201,
                json: () => Promise.resolve({ message: 'Citation ajoutée avec succès', quote })
            })

            expect(await addQuote(input)).toEqual({ quote, error: null })
            expect(fetch).toHaveBeenCalledWith(
                '/api/quotes',
                expect.objectContaining({ method: 'POST', body: JSON.stringify(input) })
            )
        })

        it.each([
            [400, 'invalid-quote', 'Le texte est obligatoire'],
            [400, 'invalid-request', 'Champ invalide : year'],
            [429, 'too-many-quotes', 'Trop de citations ajoutées, réessaie dans une minute'],
            [403, 'read-only', 'Le site est en lecture seule pour le moment']
        ])('should return the message of the api for a %d %s', async (status, code, error) => {
            mockApiError(status, { error, code })

            expect(await addQuote(input)).toEqual({ quote: null, error })
        })

        it('should return a generic message for an error without a code', async () => {
            mockApiError(500, { error: 'Erreur interne' })

            expect(await addQuote(input)).toEqual({ quote: null, error: ADD_ERROR })
        })

        it('should return a generic message on network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await addQuote(input)).toEqual({ quote: null, error: ADD_ERROR })
        })
    })
})
