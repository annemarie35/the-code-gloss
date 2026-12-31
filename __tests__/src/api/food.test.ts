import handler from '@/src/pages/api/food'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { container } from '@/src/composition/container'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'
import { isSameOrigin } from '@/src/infrastructure/http/origin-check'
import { rateLimit } from '@/src/infrastructure/http/rate-limiter'

vi.mock('@/src/infrastructure/http/rate-limiter', () => ({
    rateLimit: vi.fn().mockReturnValue(true),
    getIp: vi.fn().mockReturnValue('127.0.0.1')
}))
vi.mock('@/src/infrastructure/http/origin-check', () => ({
    isSameOrigin: vi.fn().mockReturnValue(true)
}))
vi.mock('@/src/composition/container', () => ({
    container: { foodController: { list: vi.fn(), add: vi.fn(), update: vi.fn(), delete: vi.fn() } }
}))

const validOriginHeaders = { origin: 'http://localhost:3000', host: 'localhost:3000' }
const body = '{"title":"Is TDD dead?","url":"https://martinfowler.com"}'

describe('Food API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe.each([
        ['POST', 'add'],
        ['PUT', 'update']
    ] as const)('%s', (method, action) => {
        const request = { method, headers: validOriginHeaders, body, query: { id: '1' } }

        it(`should delegate a same-origin ${method} to the ${action} of the controller`, async () => {
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(request, res)

            expect(container.foodController[action]).toHaveBeenCalledWith(request, res)
        })

        it('should count the writes on their own limit, 10 per minute, apart from the reads', async () => {
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(request, res)

            expect(rateLimit).toHaveBeenCalledExactlyOnceWith('127.0.0.1:food-write', 10, 60_000)
        })

        it('should return 429 past the limit, without writing', async () => {
            vi.mocked(rateLimit).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(request, res)

            expect(container.foodController[action]).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(429)
            expect(json).toHaveBeenCalledWith({
                error: 'Trop de liens ajoutés ou modifiés, réessaie dans une minute',
                code: 'too-many-food-items'
            })
        })
    })

    describe('GET', () => {
        it('should delegate a GET to the list of the controller', async () => {
            const { res } = createMockApiResponse()
            const req = { method: 'GET' }

            // @ts-expect-error -- partial request mock
            await handler(req, res)

            expect(container.foodController.list).toHaveBeenCalledWith(req, res)
        })

        it('should rate limit the reads by ip to 60 per minute', async () => {
            vi.mocked(rateLimit).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method: 'GET' }, res)

            expect(rateLimit).toHaveBeenCalledWith('127.0.0.1', 60, 60_000)
            expect(res.status).toHaveBeenCalledWith(429)
            expect(json).toHaveBeenCalledWith({
                error: 'Trop de lectures des liens, réessaie dans une minute',
                code: 'too-many-reads'
            })
            expect(container.foodController.list).not.toHaveBeenCalled()
        })
    })

    describe('DELETE', () => {
        const request = { method: 'DELETE', headers: validOriginHeaders, query: { id: '1' } }

        it('should delegate a same-origin DELETE to the controller', async () => {
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(request, res)

            expect(container.foodController.delete).toHaveBeenCalledWith(request, res)
            expect(rateLimit).toHaveBeenCalledExactlyOnceWith('127.0.0.1:food-delete', 30, 60_000)
        })

        it('should return 429 past the limit, without deleting', async () => {
            vi.mocked(rateLimit).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(request, res)

            expect(container.foodController.delete).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(429)
            expect(json).toHaveBeenCalledWith({
                error: 'Trop de suppressions, réessaie dans une minute',
                code: 'too-many-deletions'
            })
        })
    })

    it.each(['POST', 'PUT', 'DELETE'])(
        'should refuse %s requests from another origin, before counting them',
        async (method) => {
            vi.mocked(isSameOrigin).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method, headers: validOriginHeaders, body, query: { id: '1' } }, res)

            expect(isSameOrigin).toHaveBeenCalledWith(validOriginHeaders)
            expect(container.foodController.add).not.toHaveBeenCalled()
            expect(container.foodController.update).not.toHaveBeenCalled()
            expect(container.foodController.delete).not.toHaveBeenCalled()
            expect(rateLimit).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(403)
            expect(json).toHaveBeenCalledWith({ error: 'Forbidden' })
        }
    )

    it('should return 405 with the allowed methods for unsupported methods', async () => {
        const { res, json, setHeader } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'PATCH' }, res)

        expect(setHeader).toHaveBeenCalledWith('Allow', 'GET, POST, PUT, DELETE')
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

    it.each(['POST', 'PUT', 'DELETE'])('should refuse a %s with 403 without writing', async (method) => {
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method, headers: validOriginHeaders, query: { id: '1' }, body: '{}' }, res)

        expect(res.status).toHaveBeenCalledWith(403)
        expect(json).toHaveBeenCalledWith({ error: 'Le site est en lecture seule pour le moment', code: 'read-only' })
        expect(container.foodController.add).not.toHaveBeenCalled()
        expect(container.foodController.update).not.toHaveBeenCalled()
        expect(container.foodController.delete).not.toHaveBeenCalled()
        expect(rateLimit).not.toHaveBeenCalled()
    })

    it('should still list the links', async () => {
        const { res } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'GET' }, res)

        expect(container.foodController.list).toHaveBeenCalled()
    })
})
