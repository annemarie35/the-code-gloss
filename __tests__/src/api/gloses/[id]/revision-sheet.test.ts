import handler from '@/src/pages/api/gloses/[id]/revision-sheet'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as rateLimiterMod from '@/src/infrastructure/http/rate-limiter'
import { revisionSheetContainer } from '@/src/composition/revision-sheet-container'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

vi.mock('@/src/infrastructure/http/rate-limiter', () => ({
    rateLimit: vi.fn().mockReturnValue(true),
    getIp: vi.fn().mockReturnValue('127.0.0.1')
}))
vi.mock('@/src/composition/revision-sheet-container', () => ({
    revisionSheetContainer: { revisionSheetController: { generate: vi.fn() } }
}))

const validOriginHeaders = { origin: 'http://localhost:3000', host: 'localhost:3000' }

const aRequest = (overrides: Record<string, unknown> = {}) => ({
    method: 'POST',
    headers: validOriginHeaders,
    query: { id: '7' },
    body: '{"language":"fr"}',
    ...overrides
})

describe('Revision sheet API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should delegate a same-origin POST to the controller', async () => {
        const { res } = createMockApiResponse()
        const req = aRequest()

        // @ts-expect-error -- partial request mock
        await handler(req, res)

        expect(revisionSheetContainer.revisionSheetController.generate).toHaveBeenCalledWith(req, res)
    })

    it('should count the sheets on their own limit of 3 a minute, apart from the other routes', async () => {
        const rateLimitSpy = vi.spyOn(rateLimiterMod, 'rateLimit')
        const { res } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler(aRequest(), res)

        expect(rateLimitSpy).toHaveBeenCalledWith('127.0.0.1:revision-sheet', 3, 60_000)
    })

    it('should return 429 with a code the page can explain when the sheet limit is exceeded', async () => {
        vi.spyOn(rateLimiterMod, 'rateLimit').mockReturnValueOnce(false)
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler(aRequest(), res)

        expect(revisionSheetContainer.revisionSheetController.generate).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(429)
        expect(json).toHaveBeenCalledWith({
            error: 'Trop de fiches de révision, réessaie dans une minute',
            code: 'too-many-revision-sheets'
        })
    })

    it('should return 403 when the origin does not match the host, without spending the limit', async () => {
        const rateLimitSpy = vi.spyOn(rateLimiterMod, 'rateLimit')
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler(aRequest({ headers: { origin: 'http://evil.example.com', host: 'localhost:3000' } }), res)

        expect(revisionSheetContainer.revisionSheetController.generate).not.toHaveBeenCalled()
        expect(rateLimitSpy).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(403)
        expect(json).toHaveBeenCalledWith({ error: 'Forbidden' })
    })

    it.each(['GET', 'PUT', 'DELETE'])(
        'should return 405 with POST as the only allowed method for %s',
        async (method) => {
            const { res, json, setHeader } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(aRequest({ method }), res)

            expect(revisionSheetContainer.revisionSheetController.generate).not.toHaveBeenCalled()
            expect(setHeader).toHaveBeenCalledWith('Allow', 'POST')
            expect(res.status).toHaveBeenCalledWith(405)
            expect(json).toHaveBeenCalledWith({ error: 'Method Not Allowed' })
        }
    )
})

describe('read-only mode', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.stubEnv('READ_ONLY', 'true')
    })

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it('should refuse a POST with 403 before reaching the controller or spending the limit', async () => {
        const rateLimitSpy = vi.spyOn(rateLimiterMod, 'rateLimit')
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler(aRequest(), res)

        expect(res.status).toHaveBeenCalledWith(403)
        expect(json).toHaveBeenCalledWith({ error: 'Le site est en lecture seule pour le moment', code: 'read-only' })
        expect(revisionSheetContainer.revisionSheetController.generate).not.toHaveBeenCalled()
        expect(rateLimitSpy).not.toHaveBeenCalled()
    })
})
