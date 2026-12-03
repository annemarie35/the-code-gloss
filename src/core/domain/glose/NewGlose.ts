import { invalidGlose, InvalidGlose } from './glose-errors'
import { isTheme, Theme } from '@/src/core/domain/models/Glose'
import { err, ok, Result } from '@/src/core/shared/result'

export type NewGlose = {
    title: string
    description: string
    tags: string
    themes: Theme[]
    createdAt: Date
}

export type GloseInput = {
    title?: unknown
    description?: unknown
    tags?: unknown
    themes?: unknown
}

type TextField = { required: string; tooLong: (max: number) => string; max: number }

const TITLE: TextField = {
    required: 'Le titre est obligatoire',
    tooLong: (max) => `Le titre ne doit pas dépasser ${max} caractères`,
    max: 100
}
const DESCRIPTION: TextField = {
    required: 'La description est obligatoire',
    tooLong: (max) => `La description ne doit pas dépasser ${max} caractères`,
    max: 500
}
const TAGS: TextField = {
    required: 'Les tags sont obligatoires',
    tooLong: (max) => `Les tags ne doivent pas dépasser ${max} caractères`,
    max: 200
}

const characterCount = (text: string) => [...text].length

const checkText = (value: unknown, field: TextField): Result<string, InvalidGlose> => {
    const text = typeof value === 'string' ? value.trim() : ''
    if (!text) return err(invalidGlose(field.required))
    if (characterCount(text) > field.max) return err(invalidGlose(field.tooLong(field.max)))
    return ok(text)
}

const checkThemes = (value: unknown): Result<Theme[], InvalidGlose> => {
    if (value === undefined) return ok([])
    if (!Array.isArray(value)) return err(invalidGlose('Les thèmes doivent être une liste'))
    const unknownTheme = value.find((theme) => !isTheme(theme))
    if (unknownTheme !== undefined) return err(invalidGlose(`Thème inconnu : ${String(unknownTheme)}`))
    return ok(value as Theme[])
}

export const createGlose = (input: GloseInput, now: Date): Result<NewGlose, InvalidGlose> => {
    const title = checkText(input.title, TITLE)
    if (!title.ok) return title
    const description = checkText(input.description, DESCRIPTION)
    if (!description.ok) return description
    const tags = checkText(input.tags, TAGS)
    if (!tags.ok) return tags
    const themes = checkThemes(input.themes)
    if (!themes.ok) return themes

    return ok({
        title: title.value,
        description: description.value,
        tags: tags.value,
        themes: themes.value,
        createdAt: now
    })
}
