import handler from '@/src/pages/api/books'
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
    container: { booksController: { list: vi.fn(), add: vi.fn() } }
}))

const validOriginHeaders = { origin: 'http://localhost:3000', host: 'localhost:3000' }
const post = { method: 'POST', headers: validOriginHeaders, body: '{"isbn":"9780321125217","title":"DDD"}' }

describe('Books API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.stubEnv('READ_ONLY', 'false')
    })

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    describe('POST', () => {
        it('should delegate a same-origin POST to the add of the controller, on the write limit', async () => {
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(post, res)

            expect(container.booksController.add).toHaveBeenCalledWith(post, res)
            expect(rateLimit).toHaveBeenCalledExactlyOnceWith('127.0.0.1:book-write', 10, 60_000)
        })

        it('should return 429 past the limit, without writing', async () => {
            vi.mocked(rateLimit).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(post, res)

            expect(container.booksController.add).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(429)
            expect(json).toHaveBeenCalledWith({
                error: 'Too many books added or updated, try again in a minute',
                code: 'too-many-books'
            })
        })

        it('should refuse a POST from another origin, before counting it', async () => {
            vi.mocked(isSameOrigin).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(post, res)

            expect(container.booksController.add).not.toHaveBeenCalled()
            expect(rateLimit).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(403)
            expect(json).toHaveBeenCalledWith({ error: 'Forbidden' })
        })

        it('should refuse a POST in read-only mode', async () => {
            vi.stubEnv('READ_ONLY', 'true')
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(post, res)

            expect(container.booksController.add).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(403)
            expect(json).toHaveBeenCalledWith({ error: 'The site is read-only for now', code: 'read-only' })
        })
    })

    describe('GET', () => {
        it('should delegate a GET to the list of the controller, even in read-only mode', async () => {
            vi.stubEnv('READ_ONLY', 'true')
            const { res } = createMockApiResponse()
            const req = { method: 'GET' }

            // @ts-expect-error -- partial request mock
            await handler(req, res)

            expect(container.booksController.list).toHaveBeenCalledWith(req, res)
            expect(rateLimit).toHaveBeenCalledWith('127.0.0.1', 60, 60_000)
        })

        it('should return 429 past the read limit', async () => {
            vi.mocked(rateLimit).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method: 'GET' }, res)

            expect(container.booksController.list).not.toHaveBeenCalled()
            expect(json).toHaveBeenCalledWith({
                error: 'Too many reads, try again in a minute',
                code: 'too-many-reads'
            })
        })
    })

    it('should return 405 with the allowed methods for unsupported methods', async () => {
        const { res, setHeader } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'PUT' }, res)

        expect(setHeader).toHaveBeenCalledWith('Allow', 'GET, POST')
        expect(res.status).toHaveBeenCalledWith(405)
    })
})
