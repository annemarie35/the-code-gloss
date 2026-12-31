import { addFood, FoodUpdateRequest, NewFoodRequest, updateFood } from '@/src/client/api/food-api'
import type { FoodItemDto } from '@/src/adapters/presenters/food-presenter'

export type FoodFormState = {
    message: string | null
    error: string | null
    refused: NewFoodRequest | FoodUpdateRequest | null
    saved: FoodItemDto | null
}

export const INITIAL_FOOD_FORM_STATE: FoodFormState = { message: null, error: null, refused: null, saved: null }

const textOf = (formData: FormData, name: string) => String(formData.get(name) ?? '')

const optionalTextOf = (formData: FormData, name: string) => textOf(formData, name) || null

export const foodRequestOf = (formData: FormData): NewFoodRequest => ({
    title: textOf(formData, 'title'),
    url: textOf(formData, 'url'),
    description: optionalTextOf(formData, 'description'),
    author: optionalTextOf(formData, 'author'),
    mediaType: textOf(formData, 'mediaType'),
    tags: optionalTextOf(formData, 'tags'),
    themes: formData.getAll('themes').map(String),
    thumbnailUrl: optionalTextOf(formData, 'thumbnailUrl')
})

export async function addFoodAction(_previousState: FoodFormState, formData: FormData): Promise<FoodFormState> {
    const request = foodRequestOf(formData)
    const response = await addFood(request)
    if (response.food === null) return { message: null, error: response.error, refused: request, saved: null }
    return {
        message: `Lien « ${response.food.title} » ajouté avec succès`,
        error: null,
        refused: null,
        saved: response.food
    }
}

export async function updateFoodAction(_previousState: FoodFormState, formData: FormData): Promise<FoodFormState> {
    const request: FoodUpdateRequest = {
        ...foodRequestOf(formData),
        removeThumbnail: formData.get('removeThumbnail') === 'on'
    }
    const response = await updateFood(Number(formData.get('id')), request)
    if (response.food === null) return { message: null, error: response.error, refused: request, saved: null }
    return {
        message: `Lien « ${response.food.title} » modifié avec succès`,
        error: null,
        refused: null,
        saved: response.food
    }
}
