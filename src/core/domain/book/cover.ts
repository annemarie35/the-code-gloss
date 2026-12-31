import { CoverError, coverUnavailable, invalidCover, InvalidCover } from './book-errors'
import { ThumbnailError } from '@/src/core/domain/food/food-errors'
import { checkWebAddress, MAX_WEB_ADDRESS_LENGTH, WebAddressProblem } from '@/src/core/domain/food/web-address'
import { err, ok, Result } from '@/src/core/shared/result'

const MESSAGES = {
    unreadable: 'The cover address is invalid',
    'not-http': 'The cover address must start with http:// or https://',
    'too-long': `The cover address must not exceed ${MAX_WEB_ADDRESS_LENGTH} characters`
} as const satisfies Record<WebAddressProblem, string>

export const checkCoverUrl = (value: string | null | undefined): Result<string | null, InvalidCover> => {
    const address = value?.trim()
    if (!address) return ok(null)
    const checked = checkWebAddress(address)
    return checked.ok ? checked : err(invalidCover(MESSAGES[checked.error]))
}

export const coverErrorOf = (error: ThumbnailError): CoverError =>
    error.kind === 'invalid-thumbnail'
        ? invalidCover('The cover must be a PNG, JPEG, WebP or GIF image of 1 MiB at most')
        : coverUnavailable(error.url, error.reason)
