import { FoodError } from '@/src/core/domain/food/food-errors'

export const foodErrorStatus = {
    'invalid-food-item': 400,
    'invalid-thumbnail': 400,
    'food-not-found': 404,
    'thumbnail-unavailable': 502
} as const satisfies Record<FoodError['kind'], number>
