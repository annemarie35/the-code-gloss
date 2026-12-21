import handler from '@/src/pages/api/rss'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { container } from '@/src/composition/container'
import { rateLimit } from '@/src/infrastructure/http/rate-limiter'
import { createMockApiResponse } from '@/__tests__/test-helpers'

vi.mock('@/src/infrastructure/http/rate-limiter', () => ({
    rateLimit: vi.fn().mockReturnValue(true),
    getIp: vi.fn().mockReturnValue('127.0.0.1')
}))
vi.mock('@/src/composition/container', () => ({
    container: { glosesController: { rss: vi.fn() } }
}))

describe('RSS API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should delegate to the controller', async () => {
        const { res } = createMockApiResponse()
        const req = { method: 'GET' }

        // @ts-expect-error -- partial request mock
        await handler(req, res)

        expect(container.glosesController.rss).toHaveBeenCalledWith(req, res)
    })

    it('should return 429 past 30 requests per minute and per ip, without reading the gloses', async () => {
        vi.mocked(rateLimit).mockReturnValueOnce(false)
        const { res, send } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'GET' }, res)

        expect(rateLimit).toHaveBeenCalledWith('127.0.0.1', 30, 60_000)
        expect(res.status).toHaveBeenCalledWith(429)
        expect(send).toHaveBeenCalledWith('Too Many Requests')
        expect(container.glosesController.rss).not.toHaveBeenCalled()
    })
})
