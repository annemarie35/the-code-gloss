import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { feedsController } from '@/src/adapters/api/feeds-controller'
import {
    feedAlreadySubscribed,
    feedInvalidUrl,
    feedNotFound,
    feedUnavailable
} from '@/src/core/domain/feed/feed-errors'
import { err, ok } from '@/src/core/shared/result'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

const subscription = {
    id: 1,
    url: 'https://blog.example.com/feed.xml',
    createdAt: new Date('2026-11-25T10:00:00.000Z')
}
const subscriptionDto = { id: 1, url: 'https://blog.example.com/feed.xml', createdAt: '2026-11-25T10:00:00.000Z' }

const feed = { title: 'Blog', items: [{ title: 'Article', description: '', link: '', pubDate: '' }] }

const buildController = (overrides: Partial<Parameters<typeof feedsController>[0]> = {}) => {
    const deps = {
        subscribeToFeed: vi.fn().mockResolvedValue(ok(subscription)),
        listFeedSubscriptions: vi.fn().mockResolvedValue([subscription]),
        unsubscribeFromFeed: vi.fn().mockResolvedValue(undefined),
        readFeed: vi.fn().mockResolvedValue(ok(feed)),
        ...overrides
    }
    return { deps, controller: feedsController(deps) }
}

describe('feedsController', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('list', () => {
        it('should return 200 with the subscriptions as DTOs', async () => {
            const { controller } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({ message: 'Voici vos flux', subscriptions: [subscriptionDto] })
        })

        it('should return 500 and log the error when listing fails', async () => {
            const failure = new Error('db down')
            const { controller } = buildController({ listFeedSubscriptions: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss feeds-controller]', failure)
        })
    })

    describe('subscribe', () => {
        it('should return 201 with the created subscription', async () => {
            const { controller, deps } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.subscribe({ body: '{"url":"https://blog.example.com/feed.xml"}' }, res)

            expect(deps.subscribeToFeed).toHaveBeenCalledWith('https://blog.example.com/feed.xml')
            expect(res.status).toHaveBeenCalledWith(201)
            expect(json).toHaveBeenCalledWith({ message: 'Flux ajouté avec succès', subscription: subscriptionDto })
        })

        it('should accept a body already parsed by Next', async () => {
            const { controller, deps } = buildController()
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.subscribe({ body: { url: 'https://blog.example.com/feed.xml' } }, res)

            expect(deps.subscribeToFeed).toHaveBeenCalledWith('https://blog.example.com/feed.xml')
            expect(res.status).toHaveBeenCalledWith(201)
        })

        it.each([
            ['an invalid JSON body', '{"url":'],
            ['a body without url', '{}'],
            ['a non string url', '{"url":42}'],
            ['a JSON null body', 'null'],
            ['no body', undefined]
        ])('should return 400 for %s', async (_label, body) => {
            const { controller, deps } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.subscribe({ body }, res)

            expect(deps.subscribeToFeed).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error: 'Le champ url est obligatoire', code: 'invalid-request' })
        })

        it('should return 400 with the domain message and its code when the url is invalid', async () => {
            const { controller } = buildController({
                subscribeToFeed: vi
                    .fn()
                    .mockResolvedValue(err(feedInvalidUrl('Seules les URLs http et https sont acceptées')))
            })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.subscribe({ body: '{"url":"ftp://example.com"}' }, res)

            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({
                error: 'Seules les URLs http et https sont acceptées',
                code: 'invalid-url'
            })
        })

        it('should return 409 with its code when the feed is already subscribed', async () => {
            const { controller } = buildController({
                subscribeToFeed: vi
                    .fn()
                    .mockResolvedValue(err(feedAlreadySubscribed('https://blog.example.com/feed.xml')))
            })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.subscribe({ body: '{"url":"https://blog.example.com/feed.xml"}' }, res)

            expect(res.status).toHaveBeenCalledWith(409)
            expect(console.error).not.toHaveBeenCalled()
            expect(json).toHaveBeenCalledWith({
                error: 'Flux déjà ajouté : https://blog.example.com/feed.xml',
                code: 'already-subscribed'
            })
        })

        it('should return 500 and log the error on an unexpected error, without its message', async () => {
            const failure = new Error('db down')
            const { controller } = buildController({ subscribeToFeed: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.subscribe({ body: '{"url":"https://blog.example.com/feed.xml"}' }, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss feeds-controller]', failure)
        })
    })

    describe('unsubscribe', () => {
        it('should return 200 after deleting the subscription', async () => {
            const { controller, deps } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.unsubscribe({ query: { id: '12' } }, res)

            expect(deps.unsubscribeFromFeed).toHaveBeenCalledWith(12)
            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({ message: 'Flux supprimé avec succès' })
        })

        it.each([['abc'], ['12abc'], ['-1'], ['0'], ['1.5'], [''], ['99999999999'], [undefined], [['1', '2']]])(
            'should return 400 when the id is %j',
            async (id) => {
                const { controller, deps } = buildController()
                const { res, json } = createMockApiResponse()

                // @ts-expect-error -- partial request and response mocks
                await controller.unsubscribe({ query: { id } }, res)

                expect(deps.unsubscribeFromFeed).not.toHaveBeenCalled()
                expect(res.status).toHaveBeenCalledWith(400)
                expect(json).toHaveBeenCalledWith({ error: 'Identifiant de flux invalide', code: 'invalid-request' })
            }
        )

        it('should return 500 and log the error when the deletion fails', async () => {
            const failure = new Error('db down')
            const { controller } = buildController({ unsubscribeFromFeed: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.unsubscribe({ query: { id: '12' } }, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss feeds-controller]', failure)
        })
    })

    describe('items', () => {
        it('should return 200 with the feed of the subscription', async () => {
            const { controller, deps } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.items({ query: { id: '1' } }, res)

            expect(deps.readFeed).toHaveBeenCalledWith(1)
            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith(feed)
        })

        it.each([[undefined], ['abc'], ['0'], ['-1'], ['1.5'], ['99999999999'], [['1', '2']]])(
            'should return 400 for the invalid id %j without reading anything',
            async (id) => {
                const { controller, deps } = buildController()
                const { res, json } = createMockApiResponse()

                // @ts-expect-error -- partial request and response mocks
                await controller.items({ query: { id } }, res)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(json).toHaveBeenCalledWith({ error: 'Identifiant de flux invalide', code: 'invalid-request' })
                expect(deps.readFeed).not.toHaveBeenCalled()
            }
        )

        it('should return 404 with its code when the subscription does not exist', async () => {
            const { controller } = buildController({ readFeed: vi.fn().mockResolvedValue(err(feedNotFound(1))) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.items({ query: { id: '1' } }, res)

            expect(console.warn).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(404)
            expect(json).toHaveBeenCalledWith({ error: 'Flux introuvable : 1', code: 'not-found' })
        })

        it('should return 502 without the reason when the feed cannot be read, and log the reason', async () => {
            const { controller } = buildController({
                readFeed: vi
                    .fn()
                    .mockResolvedValue(
                        err(feedUnavailable('https://blog.example.com/feed.xml', 'adresse interdite : 10.0.0.1'))
                    )
            })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.items({ query: { id: '1' } }, res)

            expect(res.status).toHaveBeenCalledWith(502)
            expect(json).toHaveBeenCalledWith({
                error: 'Flux inaccessible : https://blog.example.com/feed.xml',
                code: 'unavailable'
            })
            expect(console.warn).toHaveBeenCalledWith(
                '[code-gloss feeds-controller] Flux inaccessible : https://blog.example.com/feed.xml (adresse interdite : 10.0.0.1)'
            )
        })

        it('should return 500 and log the error on any other error', async () => {
            const failure = new Error('boom')
            const { controller } = buildController({ readFeed: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.items({ query: { id: '1' } }, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss feeds-controller]', failure)
        })
    })
})
