import { describe, expect, it } from 'vitest'
import { checkWebAddress } from '@/src/core/domain/food/web-address'
import { err, ok } from '@/src/core/shared/result'

describe('checkWebAddress', () => {
    it('should give the normalized address', () => {
        expect(checkWebAddress('HTTPS://Example.com')).toEqual(ok('https://example.com/'))
    })

    it('should tell an unreadable address', () => {
        expect(checkWebAddress('example.com')).toEqual(err('unreadable'))
    })

    it('should tell an address that is not http or https', () => {
        expect(checkWebAddress('javascript:alert(1)')).toEqual(err('not-http'))
    })

    it('should tell a normalized address longer than 2000 characters', () => {
        expect(checkWebAddress(`https://example.com/a${' '.repeat(700)}b`)).toEqual(err('too-long'))
    })
})
