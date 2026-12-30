import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getTagCloud } from '@/src/client/api/tags-api'
import type { TagCloudDto } from '@/src/adapters/presenters/tag-cloud-presenter'

const READ_ERROR = 'Une erreur est survenue en récupérant les tags et les thèmes'
const EMPTY_CLOUD: TagCloudDto = { tags: [], themes: [] }

const mockApiError = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status, json: () => Promise.resolve(body) })
}

describe('Tags API client', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('getTagCloud', () => {
        it('should get the tags and the themes from the relative url', async () => {
            const cloud: TagCloudDto = {
                tags: [{ name: 'Design', total: 3, gloses: 2, people: 1, quotes: 0 }],
                themes: [{ theme: 'CRAFT', total: 2, gloses: 1, people: 0, quotes: 1 }]
            }
            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                status: 200,
                json: () => Promise.resolve({ message: 'Voici vos tags et vos thèmes', ...cloud })
            })

            expect(await getTagCloud()).toEqual({ cloud, error: null })
            expect(fetch).toHaveBeenCalledWith('/api/tags', expect.objectContaining({ method: 'GET' }))
        })

        it('should return the message of the api for an error with a code', async () => {
            const error = 'Trop de lectures des tags, réessaie dans une minute'
            mockApiError(429, { error, code: 'too-many-reads' })

            expect(await getTagCloud()).toEqual({ cloud: EMPTY_CLOUD, error })
        })

        it('should return a generic message for an error without a code', async () => {
            mockApiError(500, { error: 'Erreur interne' })

            expect(await getTagCloud()).toEqual({ cloud: EMPTY_CLOUD, error: READ_ERROR })
        })

        it('should return a generic message on network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await getTagCloud()).toEqual({ cloud: EMPTY_CLOUD, error: READ_ERROR })
        })
    })
})
