import { afterEach, describe, expect, it, vi } from 'vitest'
import { addPerson, deletePerson, getAllPeople } from '@/src/actions/people-actions'
import { InitialState } from '@/src/components/people-form'
import { createMockFetchResponse } from '@/__tests__/test-helpers.ts'
import { Person } from '@/src/core/domain/Types/Person'

// The http client logs its failures with pino: keep them out of the test output
vi.mock('pino', () => ({ pino: () => ({ error: vi.fn() }) }))

const people: Person[] = [
    {
        id: 1,
        first_name: 'Ada',
        last_name: 'Lovelace',
        nickname: 'ada_codes',
        blog_url: 'https://ada.dev',
        linkedin_url: 'https://linkedin.com/in/ada',
        biography: 'First programmer',
        year_of_birth: 1815,
        tags: 'pioneer, math',
        created_at: '2000-02-01T12:00:00.000Z'
    }
]

describe('People actions', () => {
    describe('addPerson', async () => {
        const formData = {
            get: (key: string) => {
                const data: Record<string, string> = {
                    'first-name': 'Ada',
                    'last-name': 'Lovelace',
                    nickname: 'ada_codes',
                    'blog-url': 'https://ada.dev',
                    'linkedin-url': 'https://linkedin.com/in/ada',
                    biography: 'First programmer',
                    'year-of-birth': '1815',
                    tags: 'pioneer, math'
                }
                return data[key] ?? null
            },
            append: vi.fn(),
            delete: vi.fn(),
            getAll: vi.fn(),
            has: vi.fn(),
            set: vi.fn(),
            forEach: vi.fn(),
            entries: vi.fn(),
            keys: vi.fn(),
            values: vi.fn()
        }
        const initialState: InitialState = {
            message: '',
            error: ''
        }

        it('should add a person', async () => {
            const fetchResponse = createMockFetchResponse({ ok: true, status: 200 })
            global.fetch = vi.fn().mockResolvedValue(createMockFetchResponse(fetchResponse))

            // Type https://medium.com/@turingvang/typescript-2-8-3-type-must-have-a-symbol-iterator-method-that-returns-an-iterator-c240961216d4
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error
            const response = await addPerson(initialState, formData)
            expect(response).toEqual({
                error: null,
                message: 'Ada ajouté(e) avec succès'
            })
            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:3000/api/people',
                expect.objectContaining({
                    method: 'POST',
                    mode: 'cors',
                    body: '{"first_name":"Ada","last_name":"Lovelace","nickname":"ada_codes","blog_url":"https://ada.dev","linkedin_url":"https://linkedin.com/in/ada","biography":"First programmer","year_of_birth":1815,"tags":"pioneer, math"}'
                })
            )
        })

        it('should send null for empty optional fields', async () => {
            const formDataOnlyRequired = {
                get: (key: string) => {
                    const data: Record<string, string> = {
                        'first-name': 'Ada',
                        'last-name': 'Lovelace',
                        tags: 'pioneer'
                    }
                    return data[key] ?? null
                },
                append: vi.fn(),
                delete: vi.fn(),
                getAll: vi.fn(),
                has: vi.fn(),
                set: vi.fn(),
                forEach: vi.fn(),
                entries: vi.fn(),
                keys: vi.fn(),
                values: vi.fn()
            }

            global.fetch = vi.fn().mockResolvedValue(createMockFetchResponse({ ok: true, status: 200 }))

            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-expect-error
            await addPerson(initialState, formDataOnlyRequired)

            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:3000/api/people',
                expect.objectContaining({
                    body: '{"first_name":"Ada","last_name":"Lovelace","nickname":null,"blog_url":null,"linkedin_url":null,"biography":null,"year_of_birth":null,"tags":"pioneer"}'
                })
            )
        })

        describe('with error on inserting', async () => {
            afterEach(() => {
                vi.restoreAllMocks()
            })

            it('should return an error message and report the error', async () => {
                vi.spyOn(console, 'error').mockImplementation(() => {})
                vi.spyOn(console, 'log').mockImplementation(() => {})
                const fetchResponse = createMockFetchResponse({ ok: true, status: 200 })
                global.fetch = vi.fn().mockRejectedValue(createMockFetchResponse(fetchResponse))

                // Type https://medium.com/@turingvang/typescript-2-8-3-type-must-have-a-symbol-iterator-method-that-returns-an-iterator-c240961216d4
                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                // @ts-expect-error
                const response = await addPerson(initialState, formData)
                expect(response).toEqual({
                    error: "Une erreur est survenue dans l'ajout d'une personne",
                    message: null
                })
                expect(console.error).toHaveBeenCalledWith(expect.any(Error))
            })
        })
    })

    describe('deletePerson', async () => {
        it('should delete a person', async () => {
            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                status: 200,
                json: () => Promise.resolve({ message: 'Personne supprimée avec succès' })
            })

            const response = await deletePerson(1)
            expect(response).toEqual({
                error: null,
                message: 'Personne supprimée avec succès'
            })
            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:3000/api/people?id=1',
                expect.objectContaining({
                    method: 'DELETE',
                    mode: 'cors'
                })
            )
        })

        describe('with error on deleting', async () => {
            it('should return an error message', async () => {
                global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

                const response = await deletePerson(1)
                expect(response).toEqual({
                    error: "Une erreur est survenue dans la suppression d'une personne",
                    message: null
                })
            })
        })
    })

    describe('getAllPeople', async () => {
        it('should get all people', async () => {
            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                status: 200,
                json: () => Promise.resolve({ people })
            })

            const response = await getAllPeople()
            expect(response).toEqual({
                error: null,
                message: null,
                people
            })
            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:3000/api/people',
                expect.objectContaining({
                    method: 'GET',
                    headers: new Headers(),
                    mode: 'cors'
                })
            )
        })

        describe('with error on fetching', async () => {
            it('should return an error message', async () => {
                global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

                const response = await getAllPeople()
                expect(response).toEqual({
                    error: 'Une erreur est survenue en récupérant la liste des personnes',
                    message: null,
                    people: []
                })
            })
        })
    })
})
