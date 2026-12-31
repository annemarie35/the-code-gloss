import { addPerson, NewPersonRequest } from '@/src/client/api/people-api'

export type PeopleFormState = {
    message: string | null
    error: string | null
    refused: NewPersonRequest | null
}

const textOf = (formData: FormData, name: string) => String(formData.get(name) ?? '')

const optionalTextOf = (formData: FormData, name: string) => textOf(formData, name) || null

const optionalNumberOf = (formData: FormData, name: string) => {
    const text = textOf(formData, name)
    return text ? Number(text) : null
}

export async function addPersonAction(_previousState: PeopleFormState, formData: FormData): Promise<PeopleFormState> {
    const request: NewPersonRequest = {
        firstName: textOf(formData, 'first-name'),
        lastName: textOf(formData, 'last-name'),
        nickname: optionalTextOf(formData, 'nickname'),
        blogUrl: optionalTextOf(formData, 'blog-url'),
        linkedinUrl: optionalTextOf(formData, 'linkedin-url'),
        biography: optionalTextOf(formData, 'biography'),
        yearOfBirth: optionalNumberOf(formData, 'year-of-birth'),
        tags: textOf(formData, 'tags'),
        themes: formData.getAll('person-themes').map(String)
    }
    const response = await addPerson(request)
    if (response.person === null) return { message: null, error: response.error, refused: request }
    return { message: `${response.person.firstName} ajouté(e) avec succès`, error: null, refused: null }
}
