import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { tagsController } from '@/src/adapters/api/tags-controller'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

const CLOUD = {
    tags: [{ name: 'Design', total: 3, gloses: 2, people: 1, quotes: 0 }],
    themes: [{ theme: 'CRAFT' as const, total: 2, gloses: 1, people: 0, quotes: 1 }]
}

describe('tagsController', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('list', () => {
        it('should return 200 with the tags and the themes of the cloud', async () => {
            const controller = tagsController({ countLabels: vi.fn().mockResolvedValue(CLOUD) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({ message: 'Voici vos tags et vos thèmes', ...CLOUD })
        })

        it('should return 500 and log the error when the labels cannot be read, without its message', async () => {
            const failure = new Error('connection refused')
            const controller = tagsController({ countLabels: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss tags-controller]', failure)
        })
    })
})
