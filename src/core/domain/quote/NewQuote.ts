import { Quote } from './Quote'
import { invalidQuote, InvalidQuote } from './quote-errors'
import { err, ok, Result } from '@/src/core/shared/result'
import { characterCount, hasNul } from '@/src/core/shared/text'
import { latestYearOnEarth } from '@/src/core/shared/year'
import { checkThemes } from '@/src/core/domain/theme/check-themes'

export type NewQuote = Omit<Quote, 'id'>

export type QuoteInput = {
    text?: string | null
    author?: string | null
    source?: string | null
    year?: number | null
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

const TEXT: RequiredField = { ...textField('Le texte', 2000), required: 'Le texte est obligatoire' }
const AUTHOR: RequiredField = { ...textField("L'auteur", 200), required: "L'auteur est obligatoire" }
const SOURCE = textField('La source', 500)
const TAGS: TextField = {
    max: 200,
    tooLong: 'Les tags ne doivent pas dépasser 200 caractères',
    invalidCharacter: 'Les tags contiennent un caractère interdit'
}

const checkOptionalText = (value: string | null | undefined, field: TextField): Result<string | null, InvalidQuote> => {
    const text = value?.trim()
    if (!text) return ok(null)
    if (hasNul(text)) return err(invalidQuote(field.invalidCharacter))
    if (characterCount(text) > field.max) return err(invalidQuote(field.tooLong))
    return ok(text)
}

const normalizeTags = (tags: string | null | undefined): string =>
    [
        ...new Set(
            (tags ?? '')
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean)
        )
    ].join(', ')

const checkRequiredText = (value: string | null | undefined, field: RequiredField): Result<string, InvalidQuote> => {
    const text = checkOptionalText(value, field)
    if (!text.ok) return text
    return text.value === null ? err(invalidQuote(field.required)) : ok(text.value)
}

const checkYear = (year: number | null | undefined, now: Date): Result<number | null, InvalidQuote> => {
    if (year === null || year === undefined) return ok(null)
    if (!Number.isInteger(year)) return err(invalidQuote("L'année doit être un nombre entier"))
    if (year < 1) return err(invalidQuote("L'année doit être positive"))
    if (year > latestYearOnEarth(now)) return err(invalidQuote("L'année ne peut pas être dans le futur"))
    return ok(year)
}

export const createQuote = (input: QuoteInput, now: Date): Result<NewQuote, InvalidQuote> => {
    const text = checkRequiredText(input.text, TEXT)
    if (!text.ok) return text
    const author = checkRequiredText(input.author, AUTHOR)
    if (!author.ok) return author
    const source = checkOptionalText(input.source, SOURCE)
    if (!source.ok) return source
    const year = checkYear(input.year, now)
    if (!year.ok) return year
    const tags = checkOptionalText(normalizeTags(input.tags), TAGS)
    if (!tags.ok) return tags
    const themes = checkThemes(input.themes ?? undefined)
    if (!themes.ok) return err(invalidQuote(themes.error))

    return ok({
        text: text.value,
        author: author.value,
        source: source.value,
        year: year.value,
        tags: tags.value,
        themes: themes.value,
        createdAt: now
    })
}
