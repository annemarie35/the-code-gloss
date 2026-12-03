import { describe, expect, it, vi } from 'vitest'
import { getAllGlosesTerms } from '@/src/actions/gloses-actions'
import { createMockFetchResponse, gloses } from '@/__tests__/test-helpers.ts'

describe('Gloses actions', () => {
    describe('getAllGlosesTerms', async () => {
        it('should get all gloss terms', async () => {
            const fetchResponse = createMockFetchResponse({ data: gloses, ok: true, status: 200 })
            global.fetch = vi.fn().mockResolvedValue(createMockFetchResponse(fetchResponse))
            const response = await getAllGlosesTerms()
            expect(response).toEqual({
                error: null,
                message: null,
                gloses
            })
            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:3000/api/gloses',
                expect.objectContaining({
                    method: 'GET',
                    headers: new Headers(),
                    mode: 'cors'
                })
            )
        })

        describe('with error on inserting', async () => {
            it('should return an error message', async () => {
                const fetchResponse = createMockFetchResponse({ ok: true, status: 200 })
                global.fetch = vi.fn().mockRejectedValue(createMockFetchResponse(fetchResponse))

                const response = await getAllGlosesTerms()
                expect(response).toEqual({
                    error: 'Une erreur est survenue en récupérant la liste des gloses',
                    message: null,
                    gloses: []
                })
            })
        })
    })
})
