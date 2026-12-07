import handler from '@/src/pages/api/people'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as addPersonMod from '@/src/core/domain/usecases/add-person.ts'
import { container } from '@/src/composition/container'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'
import { isSameOrigin } from '@/src/infrastructure/http/origin-check'
import { rateLimit } from '@/src/lib/rate-limiter'

vi.mock('@/src/lib/rate-limiter', () => ({
    rateLimit: vi.fn().mockReturnValue(true),
    getIp: vi.fn().mockReturnValue('127.0.0.1')
}))
vi.mock('@/src/infrastructure/http/origin-check', () => ({
    isSameOrigin: vi.fn().mockReturnValue(true)
}))
vi.mock('@/src/composition/container', () => ({
    container: { peopleController: { list: vi.fn(), delete: vi.fn() } }
}))

const validOriginHeaders = { origin: 'http://localhost:3000', host: 'localhost:3000' }
const body = '{"first_name":"Ada"}'

describe('People API', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe('Create a person', () => {
        it('should create a person when request method is POST with valid origin', async () => {
            const addPersonSpy = vi.spyOn(addPersonMod, 'addPerson').mockResolvedValue('succes')
            const { res, json } = createMockApiResponse()
            const request = {
                method: 'POST',
                headers: validOriginHeaders,
                body: '{"first_name":"Ada","last_name":"Lovelace","nickname":"ada_codes","blog_url":"https://ada.dev","linkedin_url":"https://linkedin.com/in/ada","biography":"First programmer","year_of_birth":"1815","tags":"pioneer, math"}'
            }

            // @ts-expect-error -- partial request mock
            await handler(request, res)

            expect(addPersonSpy).toHaveBeenCalledWith({
                first_name: 'Ada',
                last_name: 'Lovelace',
                nickname: 'ada_codes',
                blog_url: 'https://ada.dev',
                linkedin_url: 'https://linkedin.com/in/ada',
                biography: 'First programmer',
                year_of_birth: '1815',
                tags: 'pioneer, math'
            })
            expect(res.status).toHaveBeenCalledWith(201)
            expect(json).toHaveBeenCalledWith({ message: 'Personne ajoutée avec succès' })
        })
    })

    describe('Retrieve all persons', () => {
        it('should delegate a GET to the controller', async () => {
            const { res } = createMockApiResponse()
            const req = { method: 'GET' }

            // @ts-expect-error -- partial request mock
            await handler(req, res)

            expect(container.peopleController.list).toHaveBeenCalledWith(req, res)
        })

        it('should rate limit GET requests by ip to 60 per minute', async () => {
            vi.mocked(rateLimit).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method: 'GET', headers: validOriginHeaders, body, query: { id: '1' } }, res)

            expect(rateLimit).toHaveBeenCalledWith('127.0.0.1', 60, 60_000)
            expect(res.status).toHaveBeenCalledWith(429)
            expect(json).toHaveBeenCalledWith({
                error: 'Trop de lectures des personnes, réessaie dans une minute',
                code: 'too-many-reads'
            })
            expect(container.peopleController.list).not.toHaveBeenCalled()
        })
    })

    describe('Delete a person by id', () => {
        const request = { method: 'DELETE', headers: validOriginHeaders, query: { id: '1' } }

        it('should delegate a same-origin DELETE to the controller', async () => {
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(request, res)

            expect(container.peopleController.delete).toHaveBeenCalledWith(request, res)
        })

        it('should count the deletions on their own limit, 30 per minute, apart from the reads', async () => {
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(request, res)

            expect(rateLimit).toHaveBeenCalledExactlyOnceWith('127.0.0.1:person-delete', 30, 60_000)
        })

        it('should return 429 past the limit, without deleting', async () => {
            vi.mocked(rateLimit).mockReturnValueOnce(false)
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler(request, res)

            expect(container.peopleController.delete).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(429)
            expect(json).toHaveBeenCalledWith({
                error: 'Trop de suppressions, réessaie dans une minute',
                code: 'too-many-deletions'
            })
        })
    })

    it.each(['POST', 'DELETE'])(
        'should refuse %s requests from another origin, before counting them',
        async (method) => {
            vi.mocked(isSameOrigin).mockReturnValueOnce(false)
            const addPersonSpy = vi.spyOn(addPersonMod, 'addPerson').mockResolvedValue('succes')
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request mock
            await handler({ method, headers: validOriginHeaders, body, query: { id: '1' } }, res)

            expect(isSameOrigin).toHaveBeenCalledWith(validOriginHeaders)
            expect(addPersonSpy).not.toHaveBeenCalled()
            expect(container.peopleController.delete).not.toHaveBeenCalled()
            expect(rateLimit).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(403)
            expect(json).toHaveBeenCalledWith({ error: 'Forbidden' })
        }
    )

    it('should return 405 with the allowed methods for unsupported methods', async () => {
        const { res, json, setHeader } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'PUT' }, res)

        expect(setHeader).toHaveBeenCalledWith('Allow', 'GET, POST, DELETE')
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
        vi.restoreAllMocks()
    })

    it('should refuse a POST with 403 without adding the person', async () => {
        const addPersonSpy = vi.spyOn(addPersonMod, 'addPerson').mockResolvedValue('succes')
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'POST', headers: validOriginHeaders, query: {}, body: '{}' }, res)

        expect(res.status).toHaveBeenCalledWith(403)
        expect(json).toHaveBeenCalledWith({ error: 'Le site est en lecture seule pour le moment', code: 'read-only' })
        expect(addPersonSpy).not.toHaveBeenCalled()
    })

    it('should refuse a DELETE with 403 without deleting the person', async () => {
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request mock
        await handler({ method: 'DELETE', headers: validOriginHeaders, query: { id: '1' } }, res)

        expect(res.status).toHaveBeenCalledWith(403)
        expect(json).toHaveBeenCalledWith({ error: 'Le site est en lecture seule pour le moment', code: 'read-only' })
        expect(container.peopleController.delete).not.toHaveBeenCalled()
        expect(rateLimit).not.toHaveBeenCalled()
    })
})
