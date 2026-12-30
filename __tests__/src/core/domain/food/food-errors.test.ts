import { describe, expect, it } from 'vitest'
import {
    foodItemNotFound,
    invalidFoodItem,
    invalidThumbnail,
    thumbnailUnavailable
} from '@/src/core/domain/food/food-errors'

describe('food errors', () => {
    it('should build an invalid food item error with its message', () => {
        expect(invalidFoodItem('Le titre est obligatoire')).toEqual({
            kind: 'invalid-food-item',
            message: 'Le titre est obligatoire'
        })
    })

    it('should build a not found error naming the id', () => {
        expect(foodItemNotFound(12)).toEqual({ kind: 'food-not-found', message: 'Lien introuvable : 12', id: 12 })
    })

    it('should build an invalid thumbnail error with its message', () => {
        expect(invalidThumbnail("La miniature n'est pas une image acceptée")).toEqual({
            kind: 'invalid-thumbnail',
            message: "La miniature n'est pas une image acceptée"
        })
    })

    it('should build an unavailable thumbnail error that keeps its reason out of the message', () => {
        expect(thumbnailUnavailable('https://example.com/a.png', 'HTTP 500')).toEqual({
            kind: 'thumbnail-unavailable',
            message: 'Miniature inaccessible : https://example.com/a.png',
            url: 'https://example.com/a.png',
            reason: 'HTTP 500'
        })
    })
})
