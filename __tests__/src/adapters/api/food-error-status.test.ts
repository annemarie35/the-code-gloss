import { describe, expect, it } from 'vitest'
import { foodErrorStatus } from '@/src/adapters/api/food-error-status'

describe('foodErrorStatus', () => {
    it.each([
        ['invalid-food-item', 400],
        ['invalid-thumbnail', 400],
        ['food-not-found', 404],
        ['thumbnail-unavailable', 502]
    ] as const)('should answer %s with %i', (kind, status) => {
        expect(foodErrorStatus[kind]).toBe(status)
    })
})
