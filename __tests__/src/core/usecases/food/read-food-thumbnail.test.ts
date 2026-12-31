import { describe, expect, it } from 'vitest'
import { readFoodThumbnail } from '@/src/core/usecases/food/read-food-thumbnail'
import { foodItemNotFound } from '@/src/core/domain/food/food-errors'
import { err, ok } from '@/src/core/shared/result'
import { aFoodItem, aThumbnail, inMemoryFoodRepository } from '@/__tests__/fakes/in-memory-food-repository'

describe('readFoodThumbnail', () => {
    const foodRepository = inMemoryFoodRepository([aFoodItem({ id: 1 }), aFoodItem({ id: 2 })], { 1: aThumbnail() })
    const read = readFoodThumbnail({ foodRepository })

    it('should give the thumbnail of the food item', async () => {
        expect(await read(1)).toEqual(ok(aThumbnail()))
    })

    it('should tell a food item without a thumbnail as not found', async () => {
        expect(await read(2)).toEqual(err(foodItemNotFound(2)))
    })

    it('should tell an unknown id as not found', async () => {
        expect(await read(3)).toEqual(err(foodItemNotFound(3)))
    })
})
