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

export async function deletePerson(id: number): Promise<DeletePersonResponse> {
    const result = await httpRequest(`${PEOPLE_API_URL}?id=${id}`, { method: 'DELETE' })
    if (!result.ok)
        return { error: messageOf(result.error, "Une erreur est survenue dans la suppression d'une personne") }
    return { error: null }
}

export type PeopleResponse = { people: PersonDto[]; error: string | null }
export type DeletePersonResponse = { error: string | null }
