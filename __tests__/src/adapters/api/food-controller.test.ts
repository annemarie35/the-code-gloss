import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { foodController } from '@/src/adapters/api/food-controller'
import {
    foodItemNotFound,
    invalidFoodItem,
    invalidThumbnail,
    thumbnailUnavailable
} from '@/src/core/domain/food/food-errors'
import { toFoodItemDto } from '@/src/adapters/presenters/food-presenter'
import { err, ok } from '@/src/core/shared/result'
import { aFoodItem, aThumbnail } from '@/__tests__/fakes/in-memory-food-repository'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

const TDD = aFoodItem({ id: 7 })
const INPUT = {
    title: 'Is TDD dead?',
    url: 'https://martinfowler.com/articles/is-tdd-dead/',
    description: 'Une série de conversations.',
    author: 'Martin Fowler',
    mediaType: 'VIDEO',
    tags: 'TDD',
    themes: ['TEST'],
    thumbnailUrl: 'https://martinfowler.com/tdd.png'
}

const buildController = ({
    listFood = vi.fn().mockResolvedValue([]),
    addFood = vi.fn().mockResolvedValue(ok(TDD)),
    updateFood = vi.fn().mockResolvedValue(ok(TDD)),
    deleteFood = vi.fn().mockResolvedValue(undefined),
    readFoodThumbnail = vi.fn().mockResolvedValue(ok(aThumbnail()))
} = {}) => ({
    addFood,
    updateFood,
    deleteFood,
    readFoodThumbnail,
    controller: foodController({ listFood, addFood, updateFood, deleteFood, readFoodThumbnail })
})

const INVALID_BODIES: [string, unknown, string][] = [
    ['an unreadable JSON', '{', 'Le corps de la requête doit être un objet JSON'],
    ['a JSON array', '[]', 'Le corps de la requête doit être un objet JSON'],
    ['no body', undefined, 'Le corps de la requête doit être un objet JSON'],
    ['a title that is not a text', { ...INPUT, title: 42 }, 'Champ invalide : title'],
    ['a link that is not a text', { ...INPUT, url: ['https://a.test'] }, 'Champ invalide : url'],
    ['a description that is not a text', { ...INPUT, description: {} }, 'Champ invalide : description'],
    ['an author that is not a text', { ...INPUT, author: 1 }, 'Champ invalide : author'],
    ['a media type that is not a text', { ...INPUT, mediaType: 2 }, 'Champ invalide : mediaType'],
    ['tags that are not a text', { ...INPUT, tags: ['TDD'] }, 'Champ invalide : tags'],
    ['themes that are not a list', { ...INPUT, themes: 'TEST' }, 'Champ invalide : themes'],
    ['a theme that is not a text', { ...INPUT, themes: ['TEST', 3] }, 'Champ invalide : themes.1'],
    ['a thumbnail address that is not a text', { ...INPUT, thumbnailUrl: 5 }, 'Champ invalide : thumbnailUrl']
]

describe('foodController', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('list', () => {
        it('should return 200 with the food items as DTOs', async () => {
            const { controller } = buildController({ listFood: vi.fn().mockResolvedValue([TDD]) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({ message: 'Voici vos liens', food: [toFoodItemDto(TDD)] })
        })

        it('should return 500 and log the error when the items cannot be read, without its message', async () => {
            const failure = new Error('connection refused')
            const { controller } = buildController({ listFood: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss food-controller]', failure)
        })
    })

    describe('add', () => {
        it.each([
            ['a JSON text', JSON.stringify(INPUT)],
            ['an object parsed by Next', INPUT]
        ])('should return 201 with the saved item for a body sent as %s', async (_label, body) => {
            const { controller, addFood } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body }, res)

            expect(addFood).toHaveBeenCalledExactlyOnceWith(INPUT)
            expect(res.status).toHaveBeenCalledWith(201)
            expect(json).toHaveBeenCalledWith({ message: 'Lien ajouté avec succès', food: toFoodItemDto(TDD) })
        })

        it('should accept null optional fields, and leave the missing ones to the domain', async () => {
            const { controller, addFood } = buildController()
            const { res } = createMockApiResponse()
            const body = { title: 'a', url: 'https://a.test', description: null, themes: null, thumbnailUrl: null }

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body }, res)

            expect(addFood).toHaveBeenCalledExactlyOnceWith(body)
            expect(res.status).toHaveBeenCalledWith(201)
        })

        it('should give the use case neither the id, the dates nor the thumbnail flag that a client would choose', async () => {
            const { controller, addFood } = buildController()
            const { res } = createMockApiResponse()
            const body = {
                ...INPUT,
                id: 1,
                createdAt: '1990-01-01',
                updatedAt: '1990-01-01',
                hasThumbnail: true,
                removeThumbnail: true
            }

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body }, res)

            expect(addFood).toHaveBeenCalledExactlyOnceWith(INPUT)
        })

        it.each([
            [invalidFoodItem('Le titre est obligatoire'), 400],
            [invalidThumbnail('La miniature ne doit pas dépasser 1 Mio'), 400]
        ])('should answer the error $kind of the use case with %i', async (error, status) => {
            const { controller } = buildController({ addFood: vi.fn().mockResolvedValue(err(error)) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: INPUT }, res)

            expect(res.status).toHaveBeenCalledWith(status)
            expect(json).toHaveBeenCalledWith({ error: error.message, code: error.kind })
        })

        it('should answer an unavailable thumbnail with 502, its reason kept in the logs only', async () => {
            const error = thumbnailUnavailable(
                'https://martinfowler.com/tdd.png',
                '10.0.0.5 résout vers une adresse interdite'
            )
            const { controller } = buildController({ addFood: vi.fn().mockResolvedValue(err(error)) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: INPUT }, res)

            expect(res.status).toHaveBeenCalledWith(502)
            expect(json).toHaveBeenCalledWith({
                error: 'Miniature inaccessible : https://martinfowler.com/tdd.png',
                code: 'thumbnail-unavailable'
            })
            expect(console.warn).toHaveBeenCalledWith(
                '[code-gloss food-controller] Miniature inaccessible : https://martinfowler.com/tdd.png (10.0.0.5 résout vers une adresse interdite)'
            )
        })

        it.each(INVALID_BODIES)('should return 400 for %s, without adding any item', async (_label, body, error) => {
            const { controller, addFood } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body }, res)

            expect(addFood).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error, code: 'invalid-request' })
        })

        it('should return 500 and log the error when the item cannot be saved', async () => {
            const failure = new Error('connection refused')
            const { controller } = buildController({ addFood: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: INPUT }, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
        })
    })

    describe('update', () => {
        it('should return 200 with the revised item, the removal of the thumbnail included', async () => {
            const { controller, updateFood } = buildController()
            const { res, json } = createMockApiResponse()
            const body = { ...INPUT, thumbnailUrl: null, removeThumbnail: true }

            // @ts-expect-error -- partial request and response mocks
            await controller.update({ query: { id: '7' }, body: JSON.stringify(body) }, res)

            expect(updateFood).toHaveBeenCalledExactlyOnceWith(7, body)
            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({ message: 'Lien modifié avec succès', food: toFoodItemDto(TDD) })
        })

        it('should give the use case neither the id nor the dates of the body', async () => {
            const { controller, updateFood } = buildController()
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.update({ query: { id: '7' }, body: { ...INPUT, id: 9, createdAt: '1990-01-01' } }, res)

            expect(updateFood).toHaveBeenCalledExactlyOnceWith(7, INPUT)
        })

        it('should answer an unknown id with 404', async () => {
            const { controller } = buildController({ updateFood: vi.fn().mockResolvedValue(err(foodItemNotFound(7))) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.update({ query: { id: '7' }, body: INPUT }, res)

            expect(res.status).toHaveBeenCalledWith(404)
            expect(json).toHaveBeenCalledWith({ error: 'Lien introuvable : 7', code: 'food-not-found' })
        })

        it.each([['12abc'], ['0'], [undefined], [['1', '2']]])(
            'should return 400 for the invalid id %j, without updating any item',
            async (id) => {
                const { controller, updateFood } = buildController()
                const { res, json } = createMockApiResponse()

                // @ts-expect-error -- partial request and response mocks
                await controller.update({ query: { id }, body: INPUT }, res)

                expect(updateFood).not.toHaveBeenCalled()
                expect(res.status).toHaveBeenCalledWith(400)
                expect(json).toHaveBeenCalledWith({ error: 'Identifiant de lien invalide', code: 'invalid-request' })
            }
        )

        it.each([
            ...INVALID_BODIES,
            [
                'a removal that is not a boolean',
                { ...INPUT, removeThumbnail: 'yes' },
                'Champ invalide : removeThumbnail'
            ]
        ])('should return 400 for %s, without updating any item', async (_label, body, error) => {
            const { controller, updateFood } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.update({ query: { id: '7' }, body }, res)

            expect(updateFood).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error, code: 'invalid-request' })
        })
    })

    describe('delete', () => {
        it('should delete the item and return 200', async () => {
            const { controller, deleteFood } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.delete({ query: { id: '12' } }, res)

            expect(deleteFood).toHaveBeenCalledExactlyOnceWith(12)
            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({ message: 'Lien supprimé avec succès' })
        })

        it('should return 400 for an invalid id, without deleting any item', async () => {
            const { controller, deleteFood } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.delete({ query: { id: 'x' } }, res)

            expect(deleteFood).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error: 'Identifiant de lien invalide', code: 'invalid-request' })
        })
    })

    describe('thumbnail', () => {
        it('should send the image with its detected type, kept from sniffing, scripts and shared caches', async () => {
            const thumbnail = aThumbnail()
            const { controller, readFoodThumbnail } = buildController({
                readFoodThumbnail: vi.fn().mockResolvedValue(ok(thumbnail))
            })
            const { res, send, setHeader } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.thumbnail({ query: { id: '7' } }, res)

            expect(readFoodThumbnail).toHaveBeenCalledExactlyOnceWith(7)
            expect(setHeader).toHaveBeenCalledWith('Content-Type', 'image/png')
            expect(setHeader).toHaveBeenCalledWith('Content-Length', thumbnail.bytes.length)
            expect(setHeader).toHaveBeenCalledWith('X-Content-Type-Options', 'nosniff')
            expect(setHeader).toHaveBeenCalledWith('Content-Security-Policy', "default-src 'none'")
            expect(setHeader).toHaveBeenCalledWith('Cache-Control', 'private, max-age=31536000, immutable')
            expect(res.status).toHaveBeenCalledWith(200)
            expect(send).toHaveBeenCalledExactlyOnceWith(Buffer.from(thumbnail.bytes))
        })

        it('should answer 404 for an item without a thumbnail', async () => {
            const { controller } = buildController({
                readFoodThumbnail: vi.fn().mockResolvedValue(err(foodItemNotFound(7)))
            })
            const { res, json, setHeader } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.thumbnail({ query: { id: '7' } }, res)

            expect(res.status).toHaveBeenCalledWith(404)
            expect(json).toHaveBeenCalledWith({ error: 'Lien introuvable : 7', code: 'food-not-found' })
            expect(setHeader).not.toHaveBeenCalledWith('Cache-Control', expect.anything())
        })

        it('should return 400 for an invalid id', async () => {
            const { controller, readFoodThumbnail } = buildController()
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.thumbnail({ query: { id: '-1' } }, res)

            expect(readFoodThumbnail).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
        })
    })
})
