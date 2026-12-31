import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addFood, deleteFood, listFood, NewFoodRequest, updateFood } from '@/src/client/api/food-api'
import { toFoodItemDto } from '@/src/adapters/presenters/food-presenter'
import { aFoodItem } from '@/__tests__/fakes/in-memory-food-repository'

const ITEM = toFoodItemDto(aFoodItem({ id: 4 }))
const REQUEST: NewFoodRequest = {
    title: 'Is TDD dead?',
    url: 'https://martinfowler.com/articles/is-tdd-dead/',
    description: null,
    author: null,
    mediaType: 'VIDEO',
    tags: null,
    themes: ['TEST'],
    thumbnailUrl: 'https://martinfowler.com/tdd.png'
}

const mockApiAnswer = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) })
}

describe('Food API client', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('listFood', () => {
        const LIST_ERROR = 'Une erreur est survenue en récupérant la liste des liens'

        it('should get the links from the relative url', async () => {
            mockApiAnswer(200, { message: 'Voici vos liens', food: [ITEM] })

            expect(await listFood()).toEqual({ food: [ITEM], error: null })
            expect(fetch).toHaveBeenCalledWith('/api/food', expect.objectContaining({ method: 'GET' }))
        })

        it('should return the message of the api for an error with a code', async () => {
            const error = 'Trop de lectures des liens, réessaie dans une minute'
            mockApiAnswer(429, { error, code: 'too-many-reads' })

            expect(await listFood()).toEqual({ food: [], error })
        })

        it('should return a generic message for an error without a code or a network error', async () => {
            mockApiAnswer(500, { error: 'Erreur interne' })
            expect(await listFood()).toEqual({ food: [], error: LIST_ERROR })

            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))
            expect(await listFood()).toEqual({ food: [], error: LIST_ERROR })
        })
    })

    describe('addFood', () => {
        it('should post the link as JSON and give the saved one', async () => {
            mockApiAnswer(201, { message: 'Lien ajouté avec succès', food: ITEM })

            expect(await addFood(REQUEST)).toEqual({ food: ITEM, error: null })
            expect(fetch).toHaveBeenCalledWith(
                '/api/food',
                expect.objectContaining({ method: 'POST', body: JSON.stringify(REQUEST) })
            )
        })

        it('should return the message of the api for a refused thumbnail', async () => {
            const error = "La miniature n'est pas une image PNG, JPEG, WebP ou GIF"
            mockApiAnswer(400, { error, code: 'invalid-thumbnail' })

            expect(await addFood(REQUEST)).toEqual({ food: null, error })
        })

        it('should return a generic message for an error without a code', async () => {
            mockApiAnswer(500, { error: 'Erreur interne' })

            expect(await addFood(REQUEST)).toEqual({
                food: null,
                error: "Une erreur est survenue dans l'ajout d'un lien"
            })
        })
    })

    describe('updateFood', () => {
        it('should put the link with its id and give the revised one', async () => {
            mockApiAnswer(200, { message: 'Lien modifié avec succès', food: ITEM })
            const request = { ...REQUEST, removeThumbnail: true }

            expect(await updateFood(4, request)).toEqual({ food: ITEM, error: null })
            expect(fetch).toHaveBeenCalledWith(
                '/api/food?id=4',
                expect.objectContaining({ method: 'PUT', body: JSON.stringify(request) })
            )
        })

        it('should return the message of the api for an unknown link', async () => {
            mockApiAnswer(404, { error: 'Lien introuvable : 4', code: 'food-not-found' })

            expect(await updateFood(4, { ...REQUEST, removeThumbnail: false })).toEqual({
                food: null,
                error: 'Lien introuvable : 4'
            })
        })

        it('should return a generic message on network error', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network error'))

            expect(await updateFood(4, { ...REQUEST, removeThumbnail: false })).toEqual({
                food: null,
                error: "Une erreur est survenue dans la modification d'un lien"
            })
        })
    })

    describe('deleteFood', () => {
        it('should delete the link with this id', async () => {
            mockApiAnswer(200, { message: 'Lien supprimé avec succès' })

            expect(await deleteFood(12)).toEqual({ error: null })
            expect(fetch).toHaveBeenCalledWith('/api/food?id=12', expect.objectContaining({ method: 'DELETE' }))
        })

        it('should return the message of the api, or a generic one', async () => {
            const error = 'Le site est en lecture seule pour le moment'
            mockApiAnswer(403, { error, code: 'read-only' })
            expect(await deleteFood(12)).toEqual({ error })

            mockApiAnswer(500, { error: 'Erreur interne' })
            expect(await deleteFood(12)).toEqual({ error: "Une erreur est survenue dans la suppression d'un lien" })
        })
    })
})
