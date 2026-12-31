import handler from '@/src/pages/api/books/[id]/index'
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
    container: { booksController: { update: vi.fn(), delete: vi.fn() } }
}))

const validOriginHeaders = { origin: 'http://localhost:3000', host: 'localhost:3000' }
const request = (method: string) => ({ method, headers: validOriginHeaders, query: { id: '7' }, body: '{}' })

describe('Book API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.stubEnv('READ_ONLY', 'false')
    })

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it('should delegate a same-origin PUT to the update of the controller, on the write limit', async () => {
        const { res } = createMockApiResponse()
        const req = request('PUT')

        // @ts-expect-error -- partial request mock
        await handler(req, res)

        expect(container.booksController.update).toHaveBeenCalledWith(req, res)
        expect(rateLimit).toHaveBeenCalledExactlyOnceWith('127.0.0.1:book-write', 10, 60_000)
    })

    it('should delegate a same-origin DELETE to the controller, on the delete limit', async () => {
        const { res } = createMockApiResponse()
        const req = request('DELETE')

        // @ts-expect-error -- partial request mock
        await handler(req, res)

        expect(container.booksController.delete).toHaveBeenCalledWith(req, res)
        expect(rateLimit).toHaveBeenCalledExactlyOnceWith('127.0.0.1:book-delete', 30, 60_000)
    })

    it.each([
        ['PUT', 'update', { error: 'Too many books added or updated, try again in a minute', code: 'too-many-books' }],
        ['DELETE', 'delete', { error: 'Too many deletions, try again in a minute', code: 'too-many-deletions' }]
    ] as const)('should return 429 for a %s past the limit', async (method, action, answer) => {
        vi.mocked(rateLimit).mockReturnValueOnce(false)
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler(request(method), res)

        expect(container.booksController[action]).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(429)
        expect(json).toHaveBeenCalledWith(answer)
    })

    it.each(['PUT', 'DELETE'])('should refuse a %s from another origin, before counting it', async (method) => {
        vi.mocked(isSameOrigin).mockReturnValueOnce(false)
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler(request(method), res)

        expect(rateLimit).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(403)
        expect(json).toHaveBeenCalledWith({ error: 'Forbidden' })
    })

    it.each(['PUT', 'DELETE'])('should refuse a %s in read-only mode', async (method) => {
        vi.stubEnv('READ_ONLY', 'true')
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler(request(method), res)

        expect(container.booksController.update).not.toHaveBeenCalled()
        expect(container.booksController.delete).not.toHaveBeenCalled()
        expect(json).toHaveBeenCalledWith({ error: 'The site is read-only for now', code: 'read-only' })
    })

    it('should return 405 with the allowed methods for unsupported methods', async () => {
        const { res, setHeader } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'GET' }, res)

        expect(setHeader).toHaveBeenCalledWith('Allow', 'PUT, DELETE')
        expect(res.status).toHaveBeenCalledWith(405)
    })
})
