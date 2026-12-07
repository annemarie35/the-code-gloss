import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { peopleController } from '@/src/adapters/api/people-controller'
import { aPerson } from '@/__tests__/fakes/in-memory-person-repository'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

const buildController = ({
    listPeople = vi.fn().mockResolvedValue([]),
    deletePerson = vi.fn().mockResolvedValue(undefined)
} = {}) => ({
    deletePerson,
    controller: peopleController({ listPeople, deletePerson })
})

describe('peopleController', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('list', () => {
        it('should return 200 with the people as DTOs', async () => {
            const { controller } = buildController({ listPeople: vi.fn().mockResolvedValue([aPerson({ id: 5 })]) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({
                message: 'Voici vos personnes',
                people: [
                    {
                        id: 5,
                        firstName: 'Ada',
                        lastName: 'Lovelace',
                        nickname: 'ada_codes',
                        blogUrl: 'https://ada.example.com/',
                        linkedinUrl: 'https://linkedin.example.com/in/ada',
                        biography: 'Wrote the first published program.',
                        yearOfBirth: 1815,
                        tags: 'Pioneer, Math',
                        createdAt: '2026-11-24T10:00:00.000Z'
                    }
                ]
            })
        })

        it('should return 500 and log the error when the people cannot be read, without its message', async () => {
            const failure = new Error('connection refused')
            const { controller } = buildController({ listPeople: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.list({}, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss people-controller]', failure)
        })
    })

    describe('delete', () => {
        it('should delete the person and return 200', async () => {
            const { controller, deletePerson } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.delete({ query: { id: '12' } }, res)

            expect(deletePerson).toHaveBeenCalledExactlyOnceWith(12)
            expect(res.status).toHaveBeenCalledWith(200)
            expect(json).toHaveBeenCalledWith({ message: 'Personne supprimée avec succès' })
        })

        it.each([['12abc'], ['0'], ['99999999999'], [undefined], [['1', '2']]])(
            'should return 400 for the invalid id %j, without deleting anybody',
            async (id) => {
                const { controller, deletePerson } = buildController()
                const { res, json } = createMockApiResponse()

                // @ts-expect-error -- partial request and response mocks
                await controller.delete({ query: { id } }, res)

                expect(deletePerson).not.toHaveBeenCalled()
                expect(res.status).toHaveBeenCalledWith(400)
                expect(json).toHaveBeenCalledWith({
                    error: 'Identifiant de personne invalide',
                    code: 'invalid-request'
                })
            }
        )

        it('should return 500 and log the error when the deletion fails, without its message', async () => {
            const failure = new Error('connection refused')
            const { controller } = buildController({ deletePerson: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.delete({ query: { id: '12' } }, res)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(json).toHaveBeenCalledWith({ error: 'Erreur interne' })
            expect(console.error).toHaveBeenCalledWith('[code-gloss people-controller]', failure)
        })
    })
})
