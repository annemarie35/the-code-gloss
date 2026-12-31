import { describe, expect, it } from 'vitest'
import { deleteFood } from '@/src/core/usecases/food/delete-food'
import { aFoodItem, aThumbnail, inMemoryFoodRepository } from '@/__tests__/fakes/in-memory-food-repository'

describe('deleteFood', () => {
    it('should delete the food item and its thumbnail', async () => {
        const foodRepository = inMemoryFoodRepository([aFoodItem({ id: 1 }), aFoodItem({ id: 2 })], {
            1: aThumbnail()
        })

        await deleteFood({ foodRepository })(1)

        expect(await foodRepository.findAll()).toEqual([aFoodItem({ id: 2 })])
        expect(await foodRepository.findThumbnail(1)).toBeNull()
    })

    it('should do nothing for an unknown id', async () => {
        const foodRepository = inMemoryFoodRepository([aFoodItem({ id: 1 })])

        await deleteFood({ foodRepository })(9)

        expect(await foodRepository.findAll()).toEqual([aFoodItem({ id: 1 })])
    })
})
