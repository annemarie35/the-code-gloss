import handler from '@/src/pages/api/books/isbn/[isbn]'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { container } from '@/src/composition/container'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'
import { rateLimit } from '@/src/infrastructure/http/rate-limiter'

vi.mock('@/src/infrastructure/http/rate-limiter', () => ({
    rateLimit: vi.fn().mockReturnValue(true),
    getIp: vi.fn().mockReturnValue('127.0.0.1')
}))
vi.mock('@/src/composition/container', () => ({
    container: { booksController: { lookUp: vi.fn() } }
}))

const lookup = { method: 'GET', query: { isbn: '9780321125217' } }

describe('Book lookup API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.stubEnv('READ_ONLY', 'false')
    })

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it('should delegate a GET to the lookup of the controller, on its own limit of 10 a minute', async () => {
        const { res } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler(lookup, res)

        expect(container.booksController.lookUp).toHaveBeenCalledWith(lookup, res)
        expect(rateLimit).toHaveBeenCalledExactlyOnceWith('127.0.0.1:book-lookup', 10, 60_000)
    })

    it('should return 429 past the limit, without calling Open Library', async () => {
        vi.mocked(rateLimit).mockReturnValueOnce(false)
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler(lookup, res)

        expect(container.booksController.lookUp).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(429)
        expect(json).toHaveBeenCalledWith({
            error: 'Too many lookups, try again in a minute',
            code: 'too-many-lookups'
        })
    })

    it('should refuse the lookup in read-only mode, so that the server does not call Open Library for anyone', async () => {
        vi.stubEnv('READ_ONLY', 'true')
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler(lookup, res)

        expect(container.booksController.lookUp).not.toHaveBeenCalled()
        expect(rateLimit).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(403)
        expect(json).toHaveBeenCalledWith({ error: 'The site is read-only for now', code: 'read-only' })
    })

    it('should return 405 for another method', async () => {
        const { res, setHeader } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'POST' }, res)

        expect(setHeader).toHaveBeenCalledWith('Allow', 'GET')
        expect(res.status).toHaveBeenCalledWith(405)
    })
})
