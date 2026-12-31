import { Book, BookFields } from './Book'
import { invalidBook, InvalidBook, InvalidIsbn } from './book-errors'
import { normalizeIsbn } from './isbn'
import { err, ok, Result } from '@/src/core/shared/result'
import { characterCount, hasNul } from '@/src/core/shared/text'
import { checkThemes } from '@/src/core/domain/theme/check-themes'
import { normalizeTags } from '@/src/core/domain/tag/normalize-tags'

export type NewBook = Omit<Book, 'id' | 'hasCover'>

export type BookInput = {
    isbn?: string | null
    title?: string | null
    subtitle?: string | null
    authors?: string | null
    publisher?: string | null
    publishedYear?: number | null
    pageCount?: number | null
    note?: string | null
    tags?: string | null
    themes?: readonly string[] | null
}

type TextField = { max: number; tooLong: string; invalidCharacter: string }
type WholeNumberField = { min: number; max: number; outOfRange: string }

const textField = (label: string, max: number, plural = false): TextField => ({
    max,
    tooLong: `${label} must not exceed ${max} characters`,
    invalidCharacter: `${label} ${plural ? 'contain' : 'contains'} a forbidden character`
})

const wholeNumberField = (label: string, min: number, max: number): WholeNumberField => ({
    min,
    max,
    outOfRange: `${label} must be a whole number between ${min} and ${max}`
})

const TITLE = textField('The title', 300)
const SUBTITLE = textField('The subtitle', 300)
const AUTHORS = textField('The authors', 300, true)
const PUBLISHER = textField('The publisher', 200)
const NOTE = textField('The note', 2000)
const TAGS = textField('The tags', 200, true)
const PUBLISHED_YEAR = wholeNumberField('The year', 1000, 9999)
const PAGE_COUNT = wholeNumberField('The page count', 1, 99999)

const checkOptionalText = (value: string | null | undefined, field: TextField): Result<string | null, InvalidBook> => {
    const text = value?.trim()
    if (!text) return ok(null)
    if (hasNul(text)) return err(invalidBook(field.invalidCharacter))
    if (characterCount(text) > field.max) return err(invalidBook(field.tooLong))
    return ok(text)
}

const checkTitle = (value: string | null | undefined): Result<string, InvalidBook> => {
    const text = checkOptionalText(value, TITLE)
    if (!text.ok) return text
    return text.value === null ? err(invalidBook('The title is required')) : ok(text.value)
}

const checkWholeNumber = (
    value: number | null | undefined,
    field: WholeNumberField
): Result<number | null, InvalidBook> => {
    if (value === null || value === undefined) return ok(null)
    const inRange = Number.isInteger(value) && value >= field.min && value <= field.max
    return inRange ? ok(value) : err(invalidBook(field.outOfRange))
}

export const checkBookFields = (input: BookInput): Result<BookFields, InvalidBook | InvalidIsbn> => {
    const isbn = normalizeIsbn(input.isbn)
    if (!isbn.ok) return isbn
    const title = checkTitle(input.title)
    if (!title.ok) return title
    const subtitle = checkOptionalText(input.subtitle, SUBTITLE)
    if (!subtitle.ok) return subtitle
    const authors = checkOptionalText(input.authors, AUTHORS)
    if (!authors.ok) return authors
    const publisher = checkOptionalText(input.publisher, PUBLISHER)
    if (!publisher.ok) return publisher
    const publishedYear = checkWholeNumber(input.publishedYear, PUBLISHED_YEAR)
    if (!publishedYear.ok) return publishedYear
    const pageCount = checkWholeNumber(input.pageCount, PAGE_COUNT)
    if (!pageCount.ok) return pageCount
    const note = checkOptionalText(input.note, NOTE)
    if (!note.ok) return note
    const tags = checkOptionalText(normalizeTags(input.tags), TAGS)
    if (!tags.ok) return tags
    const themes = checkThemes(input.themes ?? undefined)
    if (!themes.ok) return err(invalidBook('The themes must be known themes'))

    return ok({
        isbn: isbn.value,
        title: title.value,
        subtitle: subtitle.value,
        authors: authors.value,
        publisher: publisher.value,
        publishedYear: publishedYear.value,
        pageCount: pageCount.value,
        note: note.value,
        tags: tags.value,
        themes: themes.value
    })
}

export const createBook = (input: BookInput, now: Date): Result<NewBook, InvalidBook | InvalidIsbn> => {
    const fields = checkBookFields(input)
    if (!fields.ok) return fields
    return ok({ ...fields.value, createdAt: now, updatedAt: now })
}
