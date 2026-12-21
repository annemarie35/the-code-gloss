import { invalidGlose, InvalidGlose } from './glose-errors'
import { isTheme, Theme } from '@/src/core/domain/models/Glose'
import { err, ok, Result } from '@/src/core/shared/result'
import { characterCount, hasNul } from '@/src/core/shared/text'

export type NewGlose = {
    title: string
    description: string
    tags: string
    themes: Theme[]
    introductionYear: number | null
    createdAt: Date
}

export type GloseInput = {
    title?: unknown
    description?: unknown
    tags?: unknown
    themes?: unknown
    introductionYear?: unknown
}

type TextField = { required: string; tooLong: string; invalidCharacter: string; max: number }

const TITLE: TextField = {
    required: 'Le titre est obligatoire',
    tooLong: 'Le titre ne doit pas dépasser 100 caractères',
    invalidCharacter: 'Le titre contient un caractère interdit',
    max: 100
}
const DESCRIPTION: TextField = {
    required: 'La description est obligatoire',
    tooLong: 'La description ne doit pas dépasser 500 caractères',
    invalidCharacter: 'La description contient un caractère interdit',
    max: 500
}
const TAGS: TextField = {
    required: 'Les tags sont obligatoires',
    tooLong: 'Les tags ne doivent pas dépasser 200 caractères',
    invalidCharacter: 'Les tags contiennent un caractère interdit',
    max: 200
}

const MAX_SHOWN_THEME_LENGTH = 30

const checkText = (value: unknown, field: TextField): Result<string, InvalidGlose> => {
    const text = typeof value === 'string' ? value.trim() : ''
    if (!text) return err(invalidGlose(field.required))
    if (hasNul(text)) return err(invalidGlose(field.invalidCharacter))
    if (characterCount(text) > field.max) return err(invalidGlose(field.tooLong))
    return ok(text)
}

const unknownThemeMessage = (theme: unknown) => {
    if (typeof theme !== 'string') return 'Thème inconnu'
    const shown = theme.length > MAX_SHOWN_THEME_LENGTH ? `${theme.slice(0, MAX_SHOWN_THEME_LENGTH)}…` : theme
    return `Thème inconnu : ${shown}`
}

const checkThemes = (value: unknown): Result<Theme[], InvalidGlose> => {
    if (value === undefined) return ok([])
    if (!Array.isArray(value)) return err(invalidGlose('Les thèmes doivent être une liste'))
    const unknownIndex = value.findIndex((theme) => !isTheme(theme))
    if (unknownIndex !== -1) return err(invalidGlose(unknownThemeMessage(value[unknownIndex])))
    return ok([...new Set(value as Theme[])])
}

const checkIntroductionYear = (value: unknown, now: Date): Result<number | null, InvalidGlose> => {
    //TODO replace by zod or with typescript !!
    if (value === undefined || value === null) return ok(null)
    if (typeof value !== 'number' || !Number.isInteger(value))
        return err(invalidGlose("L'année d'introduction doit être un nombre entier"))
    if (value < 1) return err(invalidGlose("L'année d'introduction doit être positive"))
    if (value > now.getUTCFullYear()) return err(invalidGlose("L'année d'introduction ne peut pas être dans le futur"))
    return ok(value)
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
    const introductionYear = checkIntroductionYear(input.introductionYear, now)
    if (!introductionYear.ok) return introductionYear

    return ok({
        title: title.value,
        description: description.value,
        tags: tags.value,
        themes: themes.value,
        introductionYear: introductionYear.value,
        createdAt: now
    })
}
