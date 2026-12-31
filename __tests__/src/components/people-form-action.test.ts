import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addPersonAction, PeopleFormState } from '@/src/components/people-form-action'
import { addPerson } from '@/src/client/api/people-api'
import { toPersonDto } from '@/src/adapters/presenters/person-presenter'
import { aPerson } from '@/__tests__/fakes/in-memory-person-repository'

vi.mock('@/src/client/api/people-api', () => ({ addPerson: vi.fn() }))

const previousState: PeopleFormState = { message: null, error: null, refused: null }

const formDataOf = (fields: Record<string, string>, themes: string[] = ['COMPUTER_SCIENCE', 'CRAFT']) => {
    const formData = new FormData()
    for (const [name, value] of Object.entries(fields)) formData.append(name, value)
    for (const theme of themes) formData.append('person-themes', theme)
    return formData
}

const COMPLETE = {
    'first-name': ' Ada ',
    'last-name': 'Lovelace',
    nickname: 'ada_codes',
    'blog-url': 'https://ada.example.com',
    'linkedin-url': 'https://linkedin.example.com/in/ada',
    biography: 'Wrote the first published program.',
    'year-of-birth': '1815',
    tags: 'Pioneer, Math'
}

describe('addPersonAction', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.mocked(addPerson).mockResolvedValue({ person: toPersonDto(aPerson()), error: null })
    })

    it('should send the fields of the form and announce the saved person', async () => {
        const state = await addPersonAction(previousState, formDataOf(COMPLETE))

        expect(addPerson).toHaveBeenCalledExactlyOnceWith({
            firstName: ' Ada ',
            lastName: 'Lovelace',
            nickname: 'ada_codes',
            blogUrl: 'https://ada.example.com',
            linkedinUrl: 'https://linkedin.example.com/in/ada',
            biography: 'Wrote the first published program.',
            yearOfBirth: 1815,
            tags: 'Pioneer, Math',
            themes: ['COMPUTER_SCIENCE', 'CRAFT']
        })
        expect(state).toEqual({ message: 'Ada ajouté(e) avec succès', error: null, refused: null })
    })

    it('should send null for the empty optional fields', async () => {
        const empty = { nickname: '', 'blog-url': '', 'linkedin-url': '', biography: '', 'year-of-birth': '' }

        await addPersonAction(previousState, formDataOf({ ...COMPLETE, ...empty }))

        expect(addPerson).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({
                nickname: null,
                blogUrl: null,
                linkedinUrl: null,
                biography: null,
                yearOfBirth: null
            })
        )
    })

    it('should send an empty list when no theme is checked', async () => {
        await addPersonAction(previousState, formDataOf(COMPLETE, []))

        expect(addPerson).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ themes: [] }))
    })

    it('should give the error back with the refused fields, so that the form keeps them', async () => {
        vi.mocked(addPerson).mockResolvedValue({ person: null, error: 'Le prénom est obligatoire' })

        const state = await addPersonAction(previousState, formDataOf(COMPLETE))

        expect(state).toEqual({
            message: null,
            error: 'Le prénom est obligatoire',
            refused: expect.objectContaining({
                nickname: 'ada_codes',
                yearOfBirth: 1815,
                themes: ['COMPUTER_SCIENCE', 'CRAFT']
            })
        })
    })
})
