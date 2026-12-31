import { FoodItem } from '@/src/core/domain/food/FoodItem'
import { InvalidFoodItem, ThumbnailError } from '@/src/core/domain/food/food-errors'
import { createFoodItem, FoodItemInput } from '@/src/core/domain/food/NewFoodItem'
import { checkThumbnailUrl } from '@/src/core/domain/food/thumbnail'
import { Clock } from '@/src/core/ports/clock'
import { FoodRepository } from '@/src/core/ports/food-repository'
import { ThumbnailFetcher } from '@/src/core/ports/thumbnail-fetcher'
import { ok, Result } from '@/src/core/shared/result'
import { copyThumbnail } from './copy-thumbnail'

export type AddFoodInput = FoodItemInput & { thumbnailUrl?: string | null }

type Deps = { foodRepository: FoodRepository; thumbnailFetcher: ThumbnailFetcher; clock: Clock }

export const addFood =
    ({ foodRepository, thumbnailFetcher, clock }: Deps) =>
    async (input: AddFoodInput): Promise<Result<FoodItem, InvalidFoodItem | ThumbnailError>> => {
        const created = createFoodItem(input, clock.now())
        if (!created.ok) return created
        const thumbnailUrl = checkThumbnailUrl(input.thumbnailUrl)
        if (!thumbnailUrl.ok) return thumbnailUrl
        const thumbnail = await copyThumbnail(thumbnailFetcher, thumbnailUrl.value)
        if (!thumbnail.ok) return thumbnail

        return ok(await foodRepository.save(created.value, thumbnail.value))
    }
