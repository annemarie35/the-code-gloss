import { MediaType } from './MediaType'
import { Theme } from '@/src/core/domain/theme/Theme'

export type FoodItemFields = {
    title: string
    url: string
    description: string | null
    author: string | null
    mediaType: MediaType
    tags: string | null
    themes: Theme[]
}

export type FoodItem = FoodItemFields & {
    id: number
    hasThumbnail: boolean
    createdAt: Date
    updatedAt: Date
}
