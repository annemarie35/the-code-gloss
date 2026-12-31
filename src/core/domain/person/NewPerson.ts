import { isWebUrl } from './is-web-url'
import { Person } from './Person'
import { invalidPerson, InvalidPerson } from './person-errors'
import { err, ok, Result } from '@/src/core/shared/result'
import { characterCount, hasNul } from '@/src/core/shared/text'
import { latestYearOnEarth } from '@/src/core/shared/year'
import { checkThemes } from '@/src/core/domain/theme/check-themes'

export type NewPerson = Omit<Person, 'id' | 'lastName' | 'tags' | 'createdAt'> & {
    lastName: string
    tags: string
    createdAt: Date
}

export type PersonInput = {
    firstName?: string | null
    lastName?: string | null
    nickname?: string | null
    blogUrl?: string | null
    linkedinUrl?: string | null
    biography?: string | null
    yearOfBirth?: number | null
    tags?: string | null
    themes?: readonly string[] | null
}

type TextField = { max: number; tooLong: string; invalidCharacter: string }
type RequiredField = TextField & { required: string }

const textField = (label: string, max: number): TextField => ({
    max,
    tooLong: `${label} ne doit pas dépasser ${max} caractères`,
    invalidCharacter: `${label} contient un caractère interdit`
})

const FIRST_NAME: RequiredField = { ...textField('Le prénom', 100), required: 'Le prénom est obligatoire' }
const LAST_NAME: RequiredField = { ...textField('Le nom', 100), required: 'Le nom est obligatoire' }
const NICKNAME = textField('Le pseudo', 100)
const BIOGRAPHY = textField('La biographie', 2000)
const TAGS: RequiredField = {
    max: 200,
    required: 'Les tags sont obligatoires',
    tooLong: 'Les tags ne doivent pas dépasser 200 caractères',
    invalidCharacter: 'Les tags contiennent un caractère interdit'
}

const MAX_URL_LENGTH = 500
const SMALLEST_YEAR = -32768
const checkOptionalText = (
    value: string | null | undefined,
    field: TextField
): Result<string | null, InvalidPerson> => {
    const text = value?.trim()
    if (!text) return ok(null)
    if (hasNul(text)) return err(invalidPerson(field.invalidCharacter))
    if (characterCount(text) > field.max) return err(invalidPerson(field.tooLong))
    return ok(text)
}

const checkRequiredText = (value: string | null | undefined, field: RequiredField): Result<string, InvalidPerson> => {
    const text = checkOptionalText(value, field)
    if (!text.ok) return text
    return text.value === null ? err(invalidPerson(field.required)) : ok(text.value)
}

const checkUrl = (value: string | null | undefined, label: string): Result<string | null, InvalidPerson> => {
    const url = checkOptionalText(value, textField(label, MAX_URL_LENGTH))
    if (!url.ok || url.value === null) return url
    return isWebUrl(url.value)
        ? url
        : err(invalidPerson(`${label} doit être une adresse complète, commençant par http:// ou https://`))
}

const checkYearOfBirth = (year: number | null | undefined, now: Date): Result<number | null, InvalidPerson> => {
    if (year === null || year === undefined) return ok(null)
    const isValid = Number.isInteger(year) && year >= SMALLEST_YEAR && year <= latestYearOnEarth(now)
    return isValid ? ok(year) : err(invalidPerson("L'année de naissance est invalide"))
}

export const createPerson = (input: PersonInput, now: Date): Result<NewPerson, InvalidPerson> => {
    const firstName = checkRequiredText(input.firstName, FIRST_NAME)
    if (!firstName.ok) return firstName
    const lastName = checkRequiredText(input.lastName, LAST_NAME)
    if (!lastName.ok) return lastName
    const nickname = checkOptionalText(input.nickname, NICKNAME)
    if (!nickname.ok) return nickname
    const blogUrl = checkUrl(input.blogUrl, "L'URL du blog")
    if (!blogUrl.ok) return blogUrl
    const linkedinUrl = checkUrl(input.linkedinUrl, "L'URL LinkedIn")
    if (!linkedinUrl.ok) return linkedinUrl
    const biography = checkOptionalText(input.biography, BIOGRAPHY)
    if (!biography.ok) return biography
    const yearOfBirth = checkYearOfBirth(input.yearOfBirth, now)
    if (!yearOfBirth.ok) return yearOfBirth
    const tags = checkRequiredText(input.tags, TAGS)
    if (!tags.ok) return tags
    const themes = checkThemes(input.themes ?? undefined)
    if (!themes.ok) return err(invalidPerson(themes.error))

    return ok({
        firstName: firstName.value,
        lastName: lastName.value,
        nickname: nickname.value,
        blogUrl: blogUrl.value,
        linkedinUrl: linkedinUrl.value,
        biography: biography.value,
        yearOfBirth: yearOfBirth.value,
        tags: tags.value,
        themes: themes.value,
        createdAt: now
    })
}
