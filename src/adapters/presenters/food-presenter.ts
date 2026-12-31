import { FoodItem } from '@/src/core/domain/food/FoodItem'
import { MediaType } from '@/src/core/domain/food/MediaType'
import { Theme } from '@/src/core/domain/theme/Theme'

export type FoodItemDto = {
    id: number
    title: string
    url: string
    description: string | null
    author: string | null
    mediaType: MediaType
    tags: string | null
    themes: Theme[]
    thumbnailUrl: string | null
    createdAt: string
    updatedAt: string
}

export const toFoodItemDto = (item: FoodItem): FoodItemDto => ({
    id: item.id,
    title: item.title,
    url: item.url,
    description: item.description,
    author: item.author,
    mediaType: item.mediaType,
    tags: item.tags,
    themes: item.themes,
    thumbnailUrl: item.hasThumbnail ? `/api/food/${item.id}/thumbnail?v=${item.updatedAt.getTime()}` : null,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString()
})
