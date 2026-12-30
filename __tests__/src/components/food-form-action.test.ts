import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addFoodAction, INITIAL_FOOD_FORM_STATE, updateFoodAction } from '@/src/components/food-form-action'
import { addFood, updateFood } from '@/src/client/api/food-api'
import { toFoodItemDto } from '@/src/adapters/presenters/food-presenter'
import { aFoodItem } from '@/__tests__/fakes/in-memory-food-repository'

vi.mock('@/src/client/api/food-api', () => ({ addFood: vi.fn(), updateFood: vi.fn() }))

const SAVED = toFoodItemDto(aFoodItem({ id: 4, title: 'Is TDD dead?' }))

const formDataOf = (fields: Record<string, string | string[]>) => {
    const formData = new FormData()
    for (const [name, value] of Object.entries(fields)) {
        for (const each of [value].flat()) formData.append(name, each)
    }
    return formData
}

const COMPLETE = {
    title: ' Is TDD dead? ',
    url: 'https://martinfowler.com/articles/is-tdd-dead/',
    description: 'Une série de conversations.',
    author: 'Martin Fowler',
    mediaType: 'VIDEO',
    tags: ' TDD ',
    themes: ['TEST', 'CRAFT'],
    thumbnailUrl: 'https://martinfowler.com/tdd.png'
}
const REQUEST = {
    title: ' Is TDD dead? ',
    url: 'https://martinfowler.com/articles/is-tdd-dead/',
    description: 'Une série de conversations.',
    author: 'Martin Fowler',
    mediaType: 'VIDEO',
    tags: ' TDD ',
    themes: ['TEST', 'CRAFT'],
    thumbnailUrl: 'https://martinfowler.com/tdd.png'
}

describe('addFoodAction', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.mocked(addFood).mockResolvedValue({ food: SAVED, error: null })
    })

    it('should send the fields of the form as typed, and announce the saved link with its title', async () => {
        const state = await addFoodAction(INITIAL_FOOD_FORM_STATE, formDataOf(COMPLETE))

        expect(addFood).toHaveBeenCalledExactlyOnceWith(REQUEST)
        expect(state).toEqual({
            message: 'Lien « Is TDD dead? » ajouté avec succès',
            error: null,
            refused: null,
            saved: SAVED
        })
    })

    it('should send null for the empty optional fields and no themes when none is checked', async () => {
        await addFoodAction(
            INITIAL_FOOD_FORM_STATE,
            formDataOf({
                title: 'a',
                url: 'https://a.test',
                mediaType: 'ARTICLE',
                description: '',
                author: '',
                tags: '',
                thumbnailUrl: ''
            })
        )

        expect(addFood).toHaveBeenCalledExactlyOnceWith({
            title: 'a',
            url: 'https://a.test',
            description: null,
            author: null,
            mediaType: 'ARTICLE',
            tags: null,
            themes: [],
            thumbnailUrl: null
        })
    })

    it('should give the error and keep what was typed when the link is refused', async () => {
        vi.mocked(addFood).mockResolvedValue({ food: null, error: 'La miniature ne doit pas dépasser 1 Mio' })

        expect(await addFoodAction(INITIAL_FOOD_FORM_STATE, formDataOf(COMPLETE))).toEqual({
            message: null,
            error: 'La miniature ne doit pas dépasser 1 Mio',
            refused: REQUEST,
            saved: null
        })
    })
})

describe('updateFoodAction', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.mocked(updateFood).mockResolvedValue({ food: SAVED, error: null })
    })

    it('should send the fields to the link of the hidden id, keeping the thumbnail by default', async () => {
        const state = await updateFoodAction(INITIAL_FOOD_FORM_STATE, formDataOf({ ...COMPLETE, id: '4' }))

        expect(updateFood).toHaveBeenCalledExactlyOnceWith(4, { ...REQUEST, removeThumbnail: false })
        expect(state).toEqual({
            message: 'Lien « Is TDD dead? » modifié avec succès',
            error: null,
            refused: null,
            saved: SAVED
        })
    })

    it('should ask to remove the thumbnail when the box is checked', async () => {
        await updateFoodAction(INITIAL_FOOD_FORM_STATE, formDataOf({ ...COMPLETE, id: '4', removeThumbnail: 'on' }))

        expect(updateFood).toHaveBeenCalledExactlyOnceWith(4, { ...REQUEST, removeThumbnail: true })
    })

    it('should give the error and keep what was typed when the update is refused', async () => {
        vi.mocked(updateFood).mockResolvedValue({ food: null, error: 'Lien introuvable : 4' })

        expect(await updateFoodAction(INITIAL_FOOD_FORM_STATE, formDataOf({ ...COMPLETE, id: '4' }))).toEqual({
            message: null,
            error: 'Lien introuvable : 4',
            refused: { ...REQUEST, removeThumbnail: false },
            saved: null
        })
    })

    it('should keep the removal of the thumbnail asked when the update is refused', async () => {
        vi.mocked(updateFood).mockResolvedValue({ food: null, error: 'Miniature inaccessible : https://a.test/a.png' })

        const state = await updateFoodAction(
            INITIAL_FOOD_FORM_STATE,
            formDataOf({ ...COMPLETE, id: '4', removeThumbnail: 'on' })
        )

        expect(state.refused).toEqual({ ...REQUEST, removeThumbnail: true })
    })
})
