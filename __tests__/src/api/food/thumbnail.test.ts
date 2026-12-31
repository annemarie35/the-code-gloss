import handler from '@/src/pages/api/food/[id]/thumbnail'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { container } from '@/src/composition/container'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'
import { rateLimit } from '@/src/infrastructure/http/rate-limiter'

vi.mock('@/src/infrastructure/http/rate-limiter', () => ({
    rateLimit: vi.fn().mockReturnValue(true),
    getIp: vi.fn().mockReturnValue('127.0.0.1')
}))
vi.mock('@/src/composition/container', () => ({
    container: { foodController: { thumbnail: vi.fn() } }
}))

describe('Food thumbnail API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should delegate a GET to the thumbnail of the controller, on its own counter of 300 a minute', async () => {
        const { res } = createMockApiResponse()
        const req = { method: 'GET', query: { id: '3' } }

        // @ts-expect-error -- partial request mock
        await handler(req, res)

        expect(rateLimit).toHaveBeenCalledExactlyOnceWith('127.0.0.1:food-thumbnail', 300, 60_000)
        expect(container.foodController.thumbnail).toHaveBeenCalledWith(req, res)
    })

    it('should return 429 past the limit', async () => {
        vi.mocked(rateLimit).mockReturnValueOnce(false)
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'GET', query: { id: '3' } }, res)

        expect(container.foodController.thumbnail).not.toHaveBeenCalled()
        expect(res.status).toHaveBeenCalledWith(429)
        expect(json).toHaveBeenCalledWith({
            error: 'Trop de miniatures lues, réessaie dans une minute',
            code: 'too-many-reads'
        })
    })

    it.each(['POST', 'PUT', 'DELETE'])('should answer %s with 405, allowing GET only', async (method) => {
        const { res, setHeader } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method, query: { id: '3' } }, res)

        expect(setHeader).toHaveBeenCalledWith('Allow', 'GET')
        expect(res.status).toHaveBeenCalledWith(405)
        expect(container.foodController.thumbnail).not.toHaveBeenCalled()
        expect(rateLimit).not.toHaveBeenCalled()
    })
})
