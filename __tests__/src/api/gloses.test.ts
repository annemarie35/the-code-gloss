import handler from '@/src/pages/api/gloses'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { container } from '@/src/composition/container'
import { rateLimit } from '@/src/infrastructure/http/rate-limiter'
import { isSameOrigin } from '@/src/infrastructure/http/origin-check'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

vi.mock('@/src/infrastructure/http/rate-limiter', () => ({
    rateLimit: vi.fn().mockReturnValue(true),
    getIp: vi.fn().mockReturnValue('127.0.0.1')
}))
vi.mock('@/src/infrastructure/http/origin-check', () => ({
    isSameOrigin: vi.fn().mockReturnValue(true)
}))
vi.mock('@/src/composition/container', () => ({
    container: { glosesController: { add: vi.fn(), list: vi.fn() } }
}))

const body = '{"title":"TDD","description":"Created by Kent Beck","tags":"XP"}'
const validOriginHeaders = { origin: 'http://localhost:3000', host: 'localhost:3000' }

describe('Gloses API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe('POST /api/gloses', () => {
        it('should delegate a same-origin POST to the controller', async () => {
            const { res } = createMockApiResponse()
            const req = { method: 'POST', headers: validOriginHeaders, body }

            // @ts-expect-error -- partial request mock
            await handler(req, res)

            expect(container.glosesController.add).toHaveBeenCalledWith(req, res)
        })

        it('should check the origin of POST requests', async () => {
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method: 'POST', headers: validOriginHeaders, body }, res)

            expect(isSameOrigin).toHaveBeenCalledWith(validOriginHeaders)
        })

        it('should refuse POST requests from another origin, before counting them', async () => {
            vi.mocked(isSameOrigin).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method: 'POST', headers: validOriginHeaders, body }, res)

            expect(container.glosesController.add).not.toHaveBeenCalled()
            expect(rateLimit).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(403)
            expect(json).toHaveBeenCalledWith({ error: 'Forbidden' })
        })

        it('should count the added gloses on their own limit, apart from the reads', async () => {
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method: 'POST', headers: validOriginHeaders, body }, res)

            expect(rateLimit).toHaveBeenCalledWith('127.0.0.1:glose-write', 10, 60_000)
        })

        it('should return 429 past the limit, without adding', async () => {
            vi.mocked(rateLimit).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method: 'POST', headers: validOriginHeaders, body }, res)

            expect(container.glosesController.add).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(429)
            expect(json).toHaveBeenCalledWith({
                error: 'Trop de gloses ajoutées, réessaie dans une minute',
                code: 'too-many-gloses'
            })
        })
    })

    describe('GET /api/gloses', () => {
        it('should still delegate a GET in read-only mode', async () => {
            vi.stubEnv('READ_ONLY', 'true')
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method: 'GET', headers: validOriginHeaders }, res)

            expect(container.glosesController.list).toHaveBeenCalledOnce()
            vi.unstubAllEnvs()
        })

        it('should delegate a GET to the controller', async () => {
            const { res } = createMockApiResponse()
            const req = { method: 'GET', headers: validOriginHeaders }

            // @ts-expect-error -- partial request mock
            await handler(req, res)

            expect(container.glosesController.list).toHaveBeenCalledWith(req, res)
        })

        it('should rate limit GET requests by ip to 60 per minute', async () => {
            vi.mocked(rateLimit).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method: 'GET', headers: validOriginHeaders, body }, res)

            expect(rateLimit).toHaveBeenCalledWith('127.0.0.1', 60, 60_000)
            expect(res.status).toHaveBeenCalledWith(429)
            expect(json).toHaveBeenCalledWith({
                error: 'Trop de lectures des gloses, réessaie dans une minute',
                code: 'too-many-reads'
            })
            expect(container.glosesController.list).not.toHaveBeenCalled()
        })
    })
    it('should return 405 with the allowed methods for any other method', async () => {
        const { res, json, setHeader } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'PUT', query: {} }, res)

        expect(setHeader).toHaveBeenCalledWith('Allow', 'GET, POST')
        expect(res.status).toHaveBeenCalledWith(405)
        expect(json).toHaveBeenCalledWith({ error: 'Method Not Allowed' })
    })
})

describe('read-only mode', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.stubEnv('READ_ONLY', 'true')
    })

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it('should refuse a POST with 403 before reaching the controller', async () => {
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'POST', headers: validOriginHeaders, query: {}, body: '{}' }, res)

        expect(res.status).toHaveBeenCalledWith(403)
        expect(json).toHaveBeenCalledWith({ error: 'Le site est en lecture seule pour le moment', code: 'read-only' })
        expect(container.glosesController.add).not.toHaveBeenCalled()
    })
})
