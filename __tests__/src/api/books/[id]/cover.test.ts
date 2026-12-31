import handler from '@/src/pages/api/books/[id]/cover'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { container } from '@/src/composition/container'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'
import { rateLimit } from '@/src/infrastructure/http/rate-limiter'

vi.mock('@/src/infrastructure/http/rate-limiter', () => ({
    rateLimit: vi.fn().mockReturnValue(true),
    getIp: vi.fn().mockReturnValue('127.0.0.1')
}))
vi.mock('@/src/composition/container', () => ({
    container: { booksController: { cover: vi.fn() } }
}))

describe('Book cover API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should delegate a GET to the cover of the controller, on its own limit of 300 a minute', async () => {
        const { res } = createMockApiResponse()
        const req = { method: 'GET', query: { id: '7' } }

        // @ts-expect-error -- partial request mock
        await handler(req, res)

        expect(container.booksController.cover).toHaveBeenCalledWith(req, res)
        expect(rateLimit).toHaveBeenCalledExactlyOnceWith('127.0.0.1:book-cover', 300, 60_000)
    })

    it('should return 429 past the limit', async () => {
        vi.mocked(rateLimit).mockReturnValueOnce(false)
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'GET', query: { id: '7' } }, res)

        expect(container.booksController.cover).not.toHaveBeenCalled()
        expect(json).toHaveBeenCalledWith({
            error: 'Too many covers read, try again in a minute',
            code: 'too-many-reads'
        })
    })

    it('should return 405 for another method', async () => {
        const { res, setHeader } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'POST' }, res)

        expect(setHeader).toHaveBeenCalledWith('Allow', 'GET')
        expect(res.status).toHaveBeenCalledWith(405)
    })
})
