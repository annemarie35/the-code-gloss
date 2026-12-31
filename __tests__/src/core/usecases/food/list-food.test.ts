import { describe, expect, it } from 'vitest'
import { listFood } from '@/src/core/usecases/food/list-food'
import { aFoodItem, aThumbnail, inMemoryFoodRepository } from '@/__tests__/fakes/in-memory-food-repository'

describe('listFood', () => {
    it('should list the food items, telling which have a thumbnail', async () => {
        const foodRepository = inMemoryFoodRepository([aFoodItem({ id: 1 }), aFoodItem({ id: 2 })], {
            2: aThumbnail()
        })

        expect(await listFood({ foodRepository })()).toEqual([
            aFoodItem({ id: 1, hasThumbnail: false }),
            aFoodItem({ id: 2, hasThumbnail: true })
        ])
    })

    it('should give an empty list when there is no food item', async () => {
        expect(await listFood({ foodRepository: inMemoryFoodRepository() })()).toEqual([])
    })
})
