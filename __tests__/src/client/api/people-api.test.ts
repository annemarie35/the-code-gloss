import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addPerson, deletePerson, listPeople } from '@/src/client/api/people-api'
import { toPersonDto } from '@/src/adapters/presenters/person-presenter'
import { aPerson } from '@/__tests__/fakes/in-memory-person-repository'

const LIST_ERROR = 'Une erreur est survenue en récupérant la liste des personnes'

const mockApiError = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status, json: () => Promise.resolve(body) })
}

describe('People API client', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('listPeople', () => {
        it('should get the people from the relative url', async () => {
            const people = [toPersonDto(aPerson())]
            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                status: 200,
                json: () => Promise.resolve({ message: 'Voici vos personnes', people })
            })

            expect(await listPeople()).toEqual({ people, error: null })
            expect(fetch).toHaveBeenCalledWith('/api/people', expect.objectContaining({ method: 'GET' }))
        })

        it('should return the message of the api for an error with a code', async () => {
            const error = 'Trop de lectures des personnes, réessaie dans une minute'
            mockApiError(429, { error, code: 'too-many-reads' })

            expect(await listPeople()).toEqual({ people: [], error })
        })

        it('should return a generic message for an error without a code', async () => {
            mockApiError(500, { error: 'Erreur interne' })

            expect(await listPeople()).toEqual({ people: [], error: LIST_ERROR })
        })

        it('should return a generic message on network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await listPeople()).toEqual({ people: [], error: LIST_ERROR })
        })
    })

    describe('deletePerson', () => {
        const DELETE_ERROR = "Une erreur est survenue dans la suppression d'une personne"

        it('should delete the person with this id', async () => {
            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                status: 200,
                json: () => Promise.resolve({ message: 'Personne supprimée avec succès' })
            })

            expect(await deletePerson(12)).toEqual({ error: null })
            expect(fetch).toHaveBeenCalledWith('/api/people?id=12', expect.objectContaining({ method: 'DELETE' }))
        })

        it('should return the message of the api for an error with a code', async () => {
            const error = 'Le site est en lecture seule pour le moment'
            mockApiError(403, { error, code: 'read-only' })

            expect(await deletePerson(12)).toEqual({ error })
        })

        it('should return a generic message for an error without a code', async () => {
            mockApiError(403, { error: 'Forbidden' })

            expect(await deletePerson(12)).toEqual({ error: DELETE_ERROR })
        })

        it('should return a generic message on network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await deletePerson(12)).toEqual({ error: DELETE_ERROR })
        })
    })

    describe('addPerson', () => {
        const ADD_ERROR = "Une erreur est survenue dans l'ajout d'une personne"
        const input = {
            firstName: 'Ada',
            lastName: 'Lovelace',
            nickname: null,
            blogUrl: null,
            linkedinUrl: null,
            biography: null,
            yearOfBirth: 1815,
            tags: 'Pioneer',
            themes: ['COMPUTER_SCIENCE']
        }

        it('should post the person and return the saved one', async () => {
            const person = toPersonDto(aPerson())
            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                status: 201,
                json: () => Promise.resolve({ message: 'Personne ajoutée avec succès', person })
            })

            expect(await addPerson(input)).toEqual({ person, error: null })
            expect(fetch).toHaveBeenCalledWith(
                '/api/people',
                expect.objectContaining({ method: 'POST', body: JSON.stringify(input) })
            )
        })

        it.each([
            [400, 'invalid-person', 'Le prénom est obligatoire'],
            [400, 'invalid-request', 'Champ invalide : yearOfBirth'],
            [429, 'too-many-people', 'Trop de personnes ajoutées, réessaie dans une minute'],
            [403, 'read-only', 'Le site est en lecture seule pour le moment']
        ])('should return the message of the api for a %d %s', async (status, code, error) => {
            mockApiError(status, { error, code })

            expect(await addPerson(input)).toEqual({ person: null, error })
        })

        it('should return a generic message for an error without a code', async () => {
            mockApiError(500, { error: 'Erreur interne' })

            expect(await addPerson(input)).toEqual({ person: null, error: ADD_ERROR })
        })

        it('should return a generic message on network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await addPerson(input)).toEqual({ person: null, error: ADD_ERROR })
        })
    })
})
