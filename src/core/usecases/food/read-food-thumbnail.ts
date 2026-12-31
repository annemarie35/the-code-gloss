import { FoodItemNotFound, foodItemNotFound } from '@/src/core/domain/food/food-errors'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { FoodRepository } from '@/src/core/ports/food-repository'
import { err, ok, Result } from '@/src/core/shared/result'

type Deps = { foodRepository: FoodRepository }

export const readFoodThumbnail =
    ({ foodRepository }: Deps) =>
    async (id: number): Promise<Result<Thumbnail, FoodItemNotFound>> => {
        const thumbnail = await foodRepository.findThumbnail(id)
        return thumbnail === null ? err(foodItemNotFound(id)) : ok(thumbnail)
    }
