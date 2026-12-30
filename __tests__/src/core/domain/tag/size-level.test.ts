import { describe, expect, it } from 'vitest'
import { sizeLevel } from '@/src/core/domain/tag/size-level'

describe('sizeLevel', () => {
    it.each([
        [1, 1],
        [2, 2],
        [3, 2],
        [5, 3],
        [10, 3],
        [18, 4],
        [26, 5],
        [40, 5]
    ])('should give %i uses out of 40 the level %i, on a logarithmic scale', (count, level) => {
        expect(sizeLevel(count, 40)).toBe(level)
    })

    it('should give the smallest level when the most used label is used once', () => {
        expect(sizeLevel(1, 1)).toBe(1)
    })

    it('should give the largest level to the most used label', () => {
        expect(sizeLevel(2, 2)).toBe(5)
    })

    it('should stay between the smallest and the largest level', () => {
        expect(sizeLevel(0, 40)).toBe(1)
        expect(sizeLevel(80, 40)).toBe(5)
    })
})
