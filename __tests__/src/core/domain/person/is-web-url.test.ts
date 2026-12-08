import { afterEach, describe, expect, it, vi } from 'vitest'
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
        'https:ada.example.com',
        'http:/ada.example.com',
        ''
    ])('should refuse %j', (url) => {
        expect(isWebUrl(url)).toBe(false)
    })

    describe('in a browser without URL.canParse, such as Safari 16', () => {
        afterEach(() => {
            vi.unstubAllGlobals()
        })

        it('should still tell a web address from another text', () => {
            vi.stubGlobal(
                'URL',
                class extends URL {
                    static canParse = undefined as unknown as typeof URL.canParse
                }
            )

            expect(isWebUrl('https://ada.example.com')).toBe(true)
            expect(isWebUrl('ada.example.com')).toBe(false)
        })
    })
})
