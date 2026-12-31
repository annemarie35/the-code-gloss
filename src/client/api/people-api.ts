import { httpRequest, messageOf } from '@/src/client/api/http-client'
import type { PersonDto } from '@/src/adapters/presenters/person-presenter'

const PEOPLE_API_URL = '/api/people'

export async function listPeople(): Promise<PeopleResponse> {
    const result = await httpRequest<{ people: PersonDto[] }>(PEOPLE_API_URL, { method: 'GET' })
    if (!result.ok) {
        return {
            people: [],
            error: messageOf(result.error, 'Une erreur est survenue en récupérant la liste des personnes')
        }
    }
    return { people: result.value.people, error: null }
}

export async function addPerson(input: NewPersonRequest): Promise<AddPersonResponse> {
    const result = await httpRequest<{ person: PersonDto }>(PEOPLE_API_URL, {
        method: 'POST',
        body: JSON.stringify(input)
    })
    if (!result.ok) {
        return { person: null, error: messageOf(result.error, "Une erreur est survenue dans l'ajout d'une personne") }
    }
    return { person: result.value.person, error: null }
}

export async function deletePerson(id: number): Promise<DeletePersonResponse> {
    const result = await httpRequest(`${PEOPLE_API_URL}?id=${id}`, { method: 'DELETE' })
    if (!result.ok)
        return { error: messageOf(result.error, "Une erreur est survenue dans la suppression d'une personne") }
    return { error: null }
}

export type PeopleResponse = { people: PersonDto[]; error: string | null }
export type NewPersonRequest = Omit<PersonDto, 'id' | 'createdAt' | 'lastName' | 'tags' | 'themes'> & {
    lastName: string
    tags: string
    themes: string[]
}
export type AddPersonResponse = { person: PersonDto; error: null } | { person: null; error: string }
export type DeletePersonResponse = { error: string | null }
