import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { glosesController } from '@/src/adapters/api/gloses-controller'
import { invalidGlose } from '@/src/core/domain/glose/glose-errors'
import { err, ok } from '@/src/core/shared/result'
import { aGlose } from '@/__tests__/fakes/in-memory-glose-repository'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

const GLOSE = aGlose({ id: 5, title: 'TDD', themes: ['CRAFT'] })
const INPUT = { title: 'TDD', description: 'Write a failing test first.', tags: 'tests', themes: ['CRAFT'] }

const buildController = (addGlose = vi.fn().mockResolvedValue(ok(GLOSE))) => ({
    addGlose,
    controller: glosesController({ addGlose })
})

describe('glosesController', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('add', () => {
        it.each([
            ['a JSON string', JSON.stringify(INPUT)],
            ['an object parsed by Next', INPUT]
        ])('should return 201 with the saved glose for a body sent as %s', async (_label, body) => {
            const { controller, addGlose } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body }, res)

            expect(addGlose).toHaveBeenCalledWith(INPUT)
            expect(res.status).toHaveBeenCalledWith(201)
            expect(json).toHaveBeenCalledWith({
                message: 'Glose ajoutée avec succès',
                glose: {
                    id: 5,
                    title: 'TDD',
                    description: GLOSE.description,
                    tags: GLOSE.tags,
                    themes: ['CRAFT'],
                    createdAt: GLOSE.created_at
                }
            })
        })

        it.each([
            ['no body', undefined],
            ['invalid JSON', '{"title":'],
            ['a JSON value that is not an object', '"TDD"'],
            ['a JSON array', '[]'],
            ['null', 'null']
        ])('should return 400 invalid-request for %s, without adding', async (_label, body) => {
            const { controller, addGlose } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body }, res)

            expect(addGlose).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({
                error: 'Le corps de la requête doit être un objet JSON',
                code: 'invalid-request'
            })
        })

        it('should return 400 with the message and the code of an invalid glose', async () => {
            const { controller } = buildController(
                vi.fn().mockResolvedValue(err(invalidGlose('Le titre est obligatoire')))
            )
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: { ...INPUT, title: '' } }, res)

            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error: 'Le titre est obligatoire', code: 'invalid-glose' })
        })

        it('should return 500 and log the error on an unexpected error, without its message', async () => {
            const failure = new Error('connection refused')
            const { controller } = buildController(vi.fn().mockRejectedValue(failure))
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: INPUT }, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss gloses-controller]', failure)
        })
    })
})
