import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { orInternalError } from '@/src/adapters/api/or-internal-error'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

describe('orInternalError', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    it('should let the response of the action through', async () => {
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial response mock
        await orInternalError(res, '[code-gloss test]', async () => res.status(201).json({ ok: true }))

        expect(res.status).toHaveBeenCalledWith(201)
        expect(json).toHaveBeenCalledWith({ ok: true })
        expect(console.error).not.toHaveBeenCalled()
    })

    it('should answer 500 without the message of the error, and log it with the prefix', async () => {
        const failure = new Error('connection refused')
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial response mock
        await orInternalError(res, '[code-gloss test]', async () => {
            throw failure
        })

        expect(res.status).toHaveBeenCalledWith(500)
        expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
        expect(console.error).toHaveBeenCalledWith('[code-gloss test]', failure)
    })

    it('should answer the 500 with the message it is given', async () => {
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial response mock
        await orInternalError(res, '[code-gloss test]', () => Promise.reject(new Error('down')), 'Internal error')

        expect(json).toHaveBeenCalledWith({ error: 'Internal error' })
    })
})
