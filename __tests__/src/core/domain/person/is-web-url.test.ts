import { describe, expect, it } from 'vitest'
import { isWebUrl } from '@/src/core/domain/person/is-web-url'

describe('isWebUrl', () => {
    it.each(['https://ada.example.com', 'http://ada.example.com/blog?page=2', 'HTTPS://ADA.EXAMPLE.COM'])(
        'should accept %s',
        (url) => {
            expect(isWebUrl(url)).toBe(true)
        }
    )

    it.each([
        'javascript:alert(1)',
        ' JavaScript:alert(1)',
        'java\nscript:alert(1)',
        'data:text/html,a',
        'ftp://ada.example.com',
        'ada.example.com',
        'https://',
        ''
    ])('should refuse %j', (url) => {
        expect(isWebUrl(url)).toBe(false)
    })
})
