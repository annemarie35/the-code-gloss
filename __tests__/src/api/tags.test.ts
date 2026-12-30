import handler from '@/src/pages/api/tags'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { container } from '@/src/composition/container'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'
import { rateLimit } from '@/src/infrastructure/http/rate-limiter'

vi.mock('@/src/infrastructure/http/rate-limiter', () => ({
    rateLimit: vi.fn().mockReturnValue(true),
    getIp: vi.fn().mockReturnValue('127.0.0.1')
}))
vi.mock('@/src/composition/container', () => ({
    container: { tagsController: { list: vi.fn() } }
}))

describe('Tags API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe('List the tags and the themes', () => {
        it('should delegate a GET to the controller', async () => {
            const { res } = createMockApiResponse()
            const req = { method: 'GET' }

            // @ts-expect-error -- partial request mock
            await handler(req, res)

            expect(container.tagsController.list).toHaveBeenCalledWith(req, res)
        })

        it('should count the reads on the read limit of the ip, 60 per minute', async () => {
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method: 'GET' }, res)

            expect(rateLimit).toHaveBeenCalledExactlyOnceWith('127.0.0.1', 60, 60_000)
        })

        it('should return 429 past the limit, without reading', async () => {
            vi.mocked(rateLimit).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method: 'GET' }, res)

            expect(container.tagsController.list).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(429)
            expect(json).toHaveBeenCalledWith({
                error: 'Trop de lectures des tags, réessaie dans une minute',
                code: 'too-many-reads'
            })
        })
    })

    it.each(['POST', 'PUT', 'DELETE'])('should return 405 with the allowed method for %s', async (method) => {
        const { res, json, setHeader } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method }, res)

        expect(container.tagsController.list).not.toHaveBeenCalled()
        expect(setHeader).toHaveBeenCalledWith('Allow', 'GET')
        expect(res.status).toHaveBeenCalledWith(405)
        expect(json).toHaveBeenCalledWith({ error: 'Method Not Allowed' })
    })
})
