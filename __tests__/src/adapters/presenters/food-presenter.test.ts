import { describe, expect, it } from 'vitest'
import { toFoodItemDto } from '@/src/adapters/presenters/food-presenter'
import { aFoodItem } from '@/__tests__/fakes/in-memory-food-repository'

describe('toFoodItemDto', () => {
    it('should expose the fields of the item, with its dates as ISO strings', () => {
        expect(toFoodItemDto(aFoodItem({ id: 3 }))).toStrictEqual({
            id: 3,
            title: 'Is TDD dead?',
            url: 'https://martinfowler.com/articles/is-tdd-dead/',
            description: 'Une série de conversations sur la place du TDD.',
            author: 'Martin Fowler, Kent Beck, David Heinemeier Hansson',
            mediaType: 'VIDEO',
            tags: 'TDD, Conversation',
            themes: ['TEST'],
            thumbnailUrl: null,
            createdAt: '2026-12-28T10:00:00.000Z',
            updatedAt: '2026-12-28T10:00:00.000Z'
        })
    })

    it('should give the address of the thumbnail, changed by each update', () => {
        const updatedAt = new Date('2026-12-30T10:00:00.000Z')

        expect(toFoodItemDto(aFoodItem({ id: 3, hasThumbnail: true, updatedAt })).thumbnailUrl).toBe(
            `/api/food/3/thumbnail?v=${updatedAt.getTime()}`
        )
    })
})
