import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { peopleController } from '@/src/adapters/api/people-controller'
import { invalidPerson } from '@/src/core/domain/person/person-errors'
import { toPersonDto } from '@/src/adapters/presenters/person-presenter'
import { err, ok } from '@/src/core/shared/result'
import { aPerson } from '@/__tests__/fakes/in-memory-person-repository'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

const GRACE = aPerson({ id: 7, firstName: 'Grace', lastName: 'Hopper' })
const INPUT = {
    firstName: 'Grace',
    lastName: 'Hopper',
    nickname: null,
    blogUrl: 'https://grace.example.com/',
    linkedinUrl: null,
    biography: 'Built the first compiler.',
    yearOfBirth: 1906,
    tags: 'Compiler',
    themes: ['COMPUTER_SCIENCE']
}

const buildController = ({
    listPeople = vi.fn().mockResolvedValue([]),
    addPerson = vi.fn().mockResolvedValue(ok(GRACE)),
    deletePerson = vi.fn().mockResolvedValue(undefined)
} = {}) => ({
    addPerson,
    deletePerson,
    controller: peopleController({ listPeople, addPerson, deletePerson })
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
                        themes: ['COMPUTER_SCIENCE'],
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

    describe('add', () => {
        it.each([
            ['a JSON text', JSON.stringify(INPUT)],
            ['an object parsed by Next', INPUT]
        ])('should return 201 with the saved person for a body sent as %s', async (_label, body) => {
            const { controller, addPerson } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body }, res)

            expect(addPerson).toHaveBeenCalledExactlyOnceWith(INPUT)
            expect(res.status).toHaveBeenCalledWith(201)
            expect(json).toHaveBeenCalledWith({ message: 'Personne ajoutée avec succès', person: toPersonDto(GRACE) })
        })

        it('should leave the missing fields to the domain, which names them', async () => {
            const { controller, addPerson } = buildController({
                addPerson: vi.fn().mockResolvedValue(err(invalidPerson('Le prénom est obligatoire')))
            })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: '{}' }, res)

            expect(addPerson).toHaveBeenCalledExactlyOnceWith({})
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error: 'Le prénom est obligatoire', code: 'invalid-person' })
        })

        it('should accept a person without themes, or with null themes', async () => {
            const { themes: _themes, ...withoutThemes } = INPUT
            const { controller, addPerson } = buildController()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: withoutThemes }, createMockApiResponse().res)
            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: { ...INPUT, themes: null } }, createMockApiResponse().res)

            expect(addPerson).toHaveBeenNthCalledWith(1, withoutThemes)
            expect(addPerson).toHaveBeenNthCalledWith(2, { ...INPUT, themes: null })
        })

        it('should leave an unknown theme to the domain, which refuses it', async () => {
            const { controller, addPerson } = buildController({
                addPerson: vi.fn().mockResolvedValue(err(invalidPerson('Thème inconnu : FOO')))
            })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: { ...INPUT, themes: ['FOO'] } }, res)

            expect(addPerson).toHaveBeenCalledExactlyOnceWith({ ...INPUT, themes: ['FOO'] })
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error: 'Thème inconnu : FOO', code: 'invalid-person' })
        })

        it('should give the use case neither the id nor the date that a client would choose', async () => {
            const { controller, addPerson } = buildController()
            const { res } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: { ...INPUT, id: 1, createdAt: '1990-01-01' } }, res)

            expect(addPerson).toHaveBeenCalledExactlyOnceWith(INPUT)
        })

        it.each([
            ['an unreadable JSON', '{', 'Le corps de la requête doit être un objet JSON'],
            ['a JSON null', 'null', 'Le corps de la requête doit être un objet JSON'],
            ['no body', undefined, 'Le corps de la requête doit être un objet JSON'],
            ['a name that is not a text', { ...INPUT, firstName: 42 }, 'Champ invalide : firstName'],
            ['a year that is not a number', { ...INPUT, yearOfBirth: '1906' }, 'Champ invalide : yearOfBirth'],
            ['themes that are not a list', { ...INPUT, themes: 'CRAFT' }, 'Champ invalide : themes'],
            ['a theme that is not a text', { ...INPUT, themes: ['CRAFT', 42] }, 'Champ invalide : themes.1']
        ])('should return 400 for %s, without adding anybody', async (_label, body, error) => {
            const { controller, addPerson } = buildController()
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body }, res)

            expect(addPerson).not.toHaveBeenCalled()
            expect(res.status).toHaveBeenCalledWith(400)
            expect(json).toHaveBeenCalledWith({ error, code: 'invalid-request' })
        })

        it('should return 500 and log the error when the person cannot be saved, without its message', async () => {
            const failure = new Error('connection refused')
            const { controller } = buildController({ addPerson: vi.fn().mockRejectedValue(failure) })
            const { res, json } = createMockApiResponse()

            // @ts-expect-error -- partial request and response mocks
            await controller.add({ body: INPUT }, res)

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
