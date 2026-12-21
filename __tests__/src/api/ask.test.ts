import handler from '@/src/pages/api/ask'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as rateLimiterMod from '@/src/infrastructure/http/rate-limiter'
import { askContainer } from '@/src/composition/ask-container'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

vi.mock('@/src/infrastructure/http/rate-limiter', () => ({
    rateLimit: vi.fn().mockReturnValue(true),
    getIp: vi.fn().mockReturnValue('127.0.0.1')
}))
vi.mock('@/src/composition/ask-container', () => ({
    askContainer: { askController: { ask: vi.fn() } }
}))

const validOriginHeaders = { origin: 'http://localhost:3000', host: 'localhost:3000' }

describe('Ask API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should delegate a same-origin POST to the controller', async () => {
        const { res } = createMockApiResponse()
        const req = { method: 'POST', headers: validOriginHeaders, body: '{"question":"What about TDD?"}' }

        // @ts-expect-error -- partial request mock
        await handler(req, res)

        expect(askContainer.askController.ask).toHaveBeenCalledWith(req, res)
    })

    it('should count the questions on their own limit, apart from the other routes', async () => {
        const rateLimitSpy = vi.spyOn(rateLimiterMod, 'rateLimit')
        const { res } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'POST', headers: validOriginHeaders, body: '{}' }, res)

        expect(rateLimitSpy).toHaveBeenCalledWith('127.0.0.1:ask', 5, 60_000)
    })

    it('should return 429 with a code the page can explain when the question limit is exceeded', async () => {
        vi.spyOn(rateLimiterMod, 'rateLimit').mockReturnValueOnce(false)
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'POST', headers: validOriginHeaders, body: '{}' }, res)

        expect(askContainer.askController.ask).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(429)
        expect(json).toHaveBeenCalledWith({
            error: 'Trop de questions, réessaie dans une minute',
            code: 'too-many-questions'
        })
    })

    it('should return 403 when the origin does not match the host, without spending the limit', async () => {
        const rateLimitSpy = vi.spyOn(rateLimiterMod, 'rateLimit')
        const { res, json } = createMockApiResponse()
        const req = {
            method: 'POST',
            headers: { origin: 'http://evil.example.com', host: 'localhost:3000' },
            body: '{}'
        }

        // @ts-expect-error -- partial request mock
        await handler(req, res)

        expect(askContainer.askController.ask).not.toHaveBeenCalled()
        expect(rateLimitSpy).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(403)
        expect(json).toHaveBeenCalledWith({ error: 'Forbidden' })
    })

    it.each(['GET', 'PUT', 'DELETE'])(
        'should return 405 with POST as the only allowed method for %s',
        async (method) => {
            const { res, json, setHeader } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method, headers: validOriginHeaders }, res)

            expect(askContainer.askController.ask).not.toHaveBeenCalled()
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

    it('should refuse a POST with 403 before reaching the controller', async () => {
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'POST', headers: validOriginHeaders, query: {}, body: '{}' }, res)

        expect(res.status).toHaveBeenCalledWith(403)
        expect(json).toHaveBeenCalledWith({ error: 'Le site est en lecture seule pour le moment', code: 'read-only' })
        expect(askContainer.askController.ask).not.toHaveBeenCalled()
    })
})
