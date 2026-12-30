import { FoodItem } from '@/src/core/domain/food/FoodItem'
import { FoodRepository } from '@/src/core/ports/food-repository'

type Deps = { foodRepository: FoodRepository }

export const listFood =
    ({ foodRepository }: Deps) =>
    async (): Promise<FoodItem[]> =>
        foodRepository.findAll()
