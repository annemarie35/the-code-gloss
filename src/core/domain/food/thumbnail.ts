import { invalidThumbnail, InvalidThumbnail } from './food-errors'
import { checkWebAddress, MAX_WEB_ADDRESS_LENGTH, WebAddressProblem } from './web-address'
import { err, ok, Result } from '@/src/core/shared/result'

export const THUMBNAIL_CONTENT_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const
export type ThumbnailContentType = (typeof THUMBNAIL_CONTENT_TYPES)[number]

export const MAX_THUMBNAIL_BYTES = 1024 * 1024

export type Thumbnail = { contentType: ThumbnailContentType; bytes: Uint8Array }

const MESSAGES = {
    unreadable: "L'adresse de la miniature est invalide",
    'not-http': "L'adresse de la miniature doit commencer par http:// ou https://",
    'too-long': `L'adresse de la miniature ne doit pas dépasser ${MAX_WEB_ADDRESS_LENGTH} caractères`
} as const satisfies Record<WebAddressProblem, string>

export const checkThumbnailUrl = (value: string | null | undefined): Result<string | null, InvalidThumbnail> => {
    const address = value?.trim()
    if (!address) return ok(null)
    const checked = checkWebAddress(address)
    return checked.ok ? checked : err(invalidThumbnail(MESSAGES[checked.error]))
}
