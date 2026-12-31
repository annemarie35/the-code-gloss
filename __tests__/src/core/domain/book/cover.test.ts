import { describe, expect, it } from 'vitest'
import { checkCoverUrl, coverErrorOf } from '@/src/core/domain/book/cover'
import { coverUnavailable, invalidCover } from '@/src/core/domain/book/book-errors'
import { invalidThumbnail, thumbnailUnavailable } from '@/src/core/domain/food/food-errors'
import { err, ok } from '@/src/core/shared/result'

const COVER_URL = 'https://covers.openlibrary.org/b/id/240727-M.jpg'

describe('checkCoverUrl', () => {
    it('should keep a web address, normalized', () => {
        expect(checkCoverUrl(` ${COVER_URL} `)).toEqual(ok(COVER_URL))
    })

    it.each([undefined, null, '', '   '])('should read %j as no cover', (value) => {
        expect(checkCoverUrl(value)).toEqual(ok(null))
    })

    it.each([
        ['not an address', 'The cover address is invalid'],
        ['ftp://covers.openlibrary.org/a.jpg', 'The cover address must start with http:// or https://'],
        [`https://covers.openlibrary.org/${'a'.repeat(2000)}`, 'The cover address must not exceed 2000 characters']
    ])('should refuse %j: %s', (value, message) => {
        expect(checkCoverUrl(value)).toEqual(err(invalidCover(message)))
    })
})

describe('coverErrorOf', () => {
    it('should turn a refused image into an invalid cover with an English message', () => {
        expect(coverErrorOf(invalidThumbnail("La miniature n'est pas une image PNG, JPEG, WebP ou GIF"))).toEqual(
            invalidCover('The cover must be a PNG, JPEG, WebP or GIF image of 1 MiB at most')
        )
    })

    it('should turn an unavailable image into an unavailable cover that keeps its reason', () => {
        expect(coverErrorOf(thumbnailUnavailable(COVER_URL, 'HTTP 500'))).toEqual(
            coverUnavailable(COVER_URL, 'HTTP 500')
        )
    })
})
