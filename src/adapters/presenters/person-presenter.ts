import { Person } from '@/src/core/domain/person/Person'
import { Theme } from '@/src/core/domain/theme/Theme'

export type PersonDto = {
    id: number
    firstName: string
    lastName: string | null
    nickname: string | null
    blogUrl: string | null
    linkedinUrl: string | null
    biography: string | null
    yearOfBirth: number | null
    tags: string | null
    themes: Theme[]
    createdAt: string | null
}

export const toPersonDto = (person: Person): PersonDto => ({
    id: person.id,
    firstName: person.firstName,
    lastName: person.lastName,
    nickname: person.nickname,
    blogUrl: person.blogUrl,
    linkedinUrl: person.linkedinUrl,
    biography: person.biography,
    yearOfBirth: person.yearOfBirth,
    tags: person.tags,
    themes: person.themes,
    createdAt: person.createdAt?.toISOString() ?? null
})
