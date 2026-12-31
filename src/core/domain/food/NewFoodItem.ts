import { FoodItem, FoodItemFields } from './FoodItem'
import { invalidFoodItem, InvalidFoodItem } from './food-errors'
import { isMediaType, MediaType } from './MediaType'
import { checkWebAddress, MAX_WEB_ADDRESS_LENGTH, WebAddressProblem } from './web-address'
import { err, ok, Result } from '@/src/core/shared/result'
import { characterCount, hasNul } from '@/src/core/shared/text'
import { checkThemes } from '@/src/core/domain/theme/check-themes'
import { normalizeTags } from '@/src/core/domain/tag/normalize-tags'

export type NewFoodItem = Omit<FoodItem, 'id' | 'hasThumbnail'>

export type FoodItemInput = {
    title?: string | null
    url?: string | null
    description?: string | null
    author?: string | null
    mediaType?: string | null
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

const TITLE: RequiredField = { ...textField('Le titre', 300), required: 'Le titre est obligatoire' }
const DESCRIPTION = textField('La description', 2000)
const AUTHOR = textField("L'auteur", 200)
const TAGS: TextField = {
    max: 200,
    tooLong: 'Les tags ne doivent pas dépasser 200 caractères',
    invalidCharacter: 'Les tags contiennent un caractère interdit'
}

const URL_MESSAGES = {
    unreadable: 'Le lien est invalide',
    'not-http': 'Le lien doit commencer par http:// ou https://',
    'too-long': `Le lien ne doit pas dépasser ${MAX_WEB_ADDRESS_LENGTH} caractères`
} as const satisfies Record<WebAddressProblem, string>

const DEFAULT_MEDIA_TYPE: MediaType = 'ARTICLE'

const checkOptionalText = (
    value: string | null | undefined,
    field: TextField
): Result<string | null, InvalidFoodItem> => {
    const text = value?.trim()
    if (!text) return ok(null)
    if (hasNul(text)) return err(invalidFoodItem(field.invalidCharacter))
    if (characterCount(text) > field.max) return err(invalidFoodItem(field.tooLong))
    return ok(text)
}

const checkRequiredText = (value: string | null | undefined, field: RequiredField): Result<string, InvalidFoodItem> => {
    const text = checkOptionalText(value, field)
    if (!text.ok) return text
    return text.value === null ? err(invalidFoodItem(field.required)) : ok(text.value)
}

const checkUrl = (value: string | null | undefined): Result<string, InvalidFoodItem> => {
    const address = value?.trim()
    if (!address) return err(invalidFoodItem('Le lien est obligatoire'))
    const checked = checkWebAddress(address)
    return checked.ok ? checked : err(invalidFoodItem(URL_MESSAGES[checked.error]))
}

const checkMediaType = (value: string | null | undefined): Result<MediaType, InvalidFoodItem> => {
    if (value === null || value === undefined || value === '') return ok(DEFAULT_MEDIA_TYPE)
    return isMediaType(value) ? ok(value) : err(invalidFoodItem('Type de média inconnu'))
}

export const checkFoodItemFields = (input: FoodItemInput): Result<FoodItemFields, InvalidFoodItem> => {
    const title = checkRequiredText(input.title, TITLE)
    if (!title.ok) return title
    const url = checkUrl(input.url)
    if (!url.ok) return url
    const description = checkOptionalText(input.description, DESCRIPTION)
    if (!description.ok) return description
    const author = checkOptionalText(input.author, AUTHOR)
    if (!author.ok) return author
    const mediaType = checkMediaType(input.mediaType)
    if (!mediaType.ok) return mediaType
    const tags = checkOptionalText(normalizeTags(input.tags), TAGS)
    if (!tags.ok) return tags
    const themes = checkThemes(input.themes ?? undefined)
    if (!themes.ok) return err(invalidFoodItem(themes.error))

    return ok({
        title: title.value,
        url: url.value,
        description: description.value,
        author: author.value,
        mediaType: mediaType.value,
        tags: tags.value,
        themes: themes.value
    })
}

export const createFoodItem = (input: FoodItemInput, now: Date): Result<NewFoodItem, InvalidFoodItem> => {
    const fields = checkFoodItemFields(input)
    if (!fields.ok) return fields
    return ok({ ...fields.value, createdAt: now, updatedAt: now })
}
