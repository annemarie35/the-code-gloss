import { httpRequest, messageOf } from '@/src/client/api/http-client'
import type { FoodItemDto } from '@/src/adapters/presenters/food-presenter'

const FOOD_API_URL = '/api/food'

export async function listFood(): Promise<FoodListResponse> {
    const result = await httpRequest<{ food: FoodItemDto[] }>(FOOD_API_URL, { method: 'GET' })
    if (!result.ok) {
        return { food: [], error: messageOf(result.error, 'Une erreur est survenue en récupérant la liste des liens') }
    }
    return { food: result.value.food, error: null }
}

export async function addFood(input: NewFoodRequest): Promise<FoodItemResponse> {
    const result = await httpRequest<{ food: FoodItemDto }>(FOOD_API_URL, {
        method: 'POST',
        body: JSON.stringify(input)
    })
    if (!result.ok) {
        return { food: null, error: messageOf(result.error, "Une erreur est survenue dans l'ajout d'un lien") }
    }
    return { food: result.value.food, error: null }
}

export async function updateFood(id: number, input: FoodUpdateRequest): Promise<FoodItemResponse> {
    const result = await httpRequest<{ food: FoodItemDto }>(`${FOOD_API_URL}?id=${id}`, {
        method: 'PUT',
        body: JSON.stringify(input)
    })
    if (!result.ok) {
        return { food: null, error: messageOf(result.error, "Une erreur est survenue dans la modification d'un lien") }
    }
    return { food: result.value.food, error: null }
}

export async function deleteFood(id: number): Promise<DeleteFoodResponse> {
    const result = await httpRequest(`${FOOD_API_URL}?id=${id}`, { method: 'DELETE' })
    if (!result.ok) return { error: messageOf(result.error, "Une erreur est survenue dans la suppression d'un lien") }
    return { error: null }
}

export type FoodListResponse = { food: FoodItemDto[]; error: string | null }
export type NewFoodRequest = {
    title: string
    url: string
    description: string | null
    author: string | null
    mediaType: string
    tags: string | null
    themes: string[]
    thumbnailUrl: string | null
}
export type FoodUpdateRequest = NewFoodRequest & { removeThumbnail: boolean }
export type FoodItemResponse = { food: FoodItemDto; error: null } | { food: null; error: string }
export type DeleteFoodResponse = { error: string | null }
