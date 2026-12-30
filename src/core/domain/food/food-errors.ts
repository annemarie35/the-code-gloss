export type InvalidFoodItem = { readonly kind: 'invalid-food-item'; readonly message: string }
export type FoodItemNotFound = { readonly kind: 'food-not-found'; readonly message: string; readonly id: number }
export type InvalidThumbnail = { readonly kind: 'invalid-thumbnail'; readonly message: string }
export type ThumbnailUnavailable = {
    readonly kind: 'thumbnail-unavailable'
    readonly message: string
    readonly url: string
    readonly reason: string
}
export type ThumbnailError = InvalidThumbnail | ThumbnailUnavailable
export type FoodError = InvalidFoodItem | FoodItemNotFound | ThumbnailError

export const invalidFoodItem = (message: string): InvalidFoodItem => ({ kind: 'invalid-food-item', message })

export const foodItemNotFound = (id: number): FoodItemNotFound => ({
    kind: 'food-not-found',
    message: `Lien introuvable : ${id}`,
    id
})

export const invalidThumbnail = (message: string): InvalidThumbnail => ({ kind: 'invalid-thumbnail', message })

export const thumbnailUnavailable = (url: string, reason: string): ThumbnailUnavailable => ({
    kind: 'thumbnail-unavailable',
    message: `Miniature inaccessible : ${url}`,
    url,
    reason
})
