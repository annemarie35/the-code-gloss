import { describe, expect, it } from 'vitest'
import { characterCount, hasNul } from '@/src/core/shared/text'

describe('characterCount', () => {
    it.each([
        ['', 0],
        ['Ada', 3],
        ['é', 1],
        ['😀😀', 2]
    ])('should count the characters of %j like a varchar of PostgreSQL', (text, count) => {
        expect(characterCount(text)).toBe(count)
    })
})

describe('hasNul', () => {
    it('should find the character that PostgreSQL cannot store', () => {
        expect(hasNul('a\u0000b')).toBe(true)
        expect(hasNul('a b\n')).toBe(false)
    })
})
