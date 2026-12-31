import { FoodItem } from '@/src/core/domain/food/FoodItem'
import { FoodItemNotFound, foodItemNotFound, InvalidFoodItem, ThumbnailError } from '@/src/core/domain/food/food-errors'
import { checkFoodItemFields } from '@/src/core/domain/food/NewFoodItem'
import { checkThumbnailUrl, Thumbnail } from '@/src/core/domain/food/thumbnail'
import { Clock } from '@/src/core/ports/clock'
import { FoodRepository, ThumbnailChange } from '@/src/core/ports/food-repository'
import { ThumbnailFetcher } from '@/src/core/ports/thumbnail-fetcher'
import { err, ok, Result } from '@/src/core/shared/result'
import { AddFoodInput } from './add-food'
import { copyThumbnail } from './copy-thumbnail'

export type UpdateFoodInput = AddFoodInput & { removeThumbnail?: boolean | null }

type Deps = { foodRepository: FoodRepository; thumbnailFetcher: ThumbnailFetcher; clock: Clock }

const thumbnailChange = (copied: Thumbnail | null, removeThumbnail: boolean): ThumbnailChange => {
    if (copied) return { kind: 'replace', thumbnail: copied }
    return removeThumbnail ? { kind: 'remove' } : { kind: 'keep' }
}

export const updateFood =
    ({ foodRepository, thumbnailFetcher, clock }: Deps) =>
    async (
        id: number,
        input: UpdateFoodInput
    ): Promise<Result<FoodItem, InvalidFoodItem | ThumbnailError | FoodItemNotFound>> => {
        const fields = checkFoodItemFields(input)
        if (!fields.ok) return fields
        const thumbnailUrl = checkThumbnailUrl(input.thumbnailUrl)
        if (!thumbnailUrl.ok) return thumbnailUrl
        if ((await foodRepository.findById(id)) === null) return err(foodItemNotFound(id))
        const thumbnail = await copyThumbnail(thumbnailFetcher, thumbnailUrl.value)
        if (!thumbnail.ok) return thumbnail

        const updated = await foodRepository.update(
            id,
            { ...fields.value, updatedAt: clock.now() },
            thumbnailChange(thumbnail.value, input.removeThumbnail === true)
        )
        return updated === null ? err(foodItemNotFound(id)) : ok(updated)
    }
