import { FoodItem, FoodItemFields } from '@/src/core/domain/food/FoodItem'
import { NewFoodItem } from '@/src/core/domain/food/NewFoodItem'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'

export type ThumbnailChange = { kind: 'keep' } | { kind: 'remove' } | { kind: 'replace'; thumbnail: Thumbnail }

export type FoodItemRevision = FoodItemFields & { updatedAt: Date }

export interface FoodRepository {
    findAll(): Promise<FoodItem[]>
    findById(id: number): Promise<FoodItem | null>
    save(item: NewFoodItem, thumbnail: Thumbnail | null): Promise<FoodItem>
    /** The item as revised, or null when no item has this id. */
    update(id: number, revision: FoodItemRevision, thumbnail: ThumbnailChange): Promise<FoodItem | null>
    delete(id: number): Promise<void>
    findThumbnail(id: number): Promise<Thumbnail | null>
}
