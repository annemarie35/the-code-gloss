import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addGlossTermAction } from '@/src/components/gloss-terms-form-action'
import { addGlose } from '@/src/client/api/gloses-api'

vi.mock('@/src/client/api/gloses-api', () => ({ addGlose: vi.fn() }))

const addGloseMock = vi.mocked(addGlose)
const previousState = { message: null, error: null }

const formDataOf = (fields: Record<string, string | string[]>) => {
    const formData = new FormData()
    for (const [name, value] of Object.entries(fields)) {
        for (const item of [value].flat()) formData.append(name, item)
    }
    return formData
}

const savedGlose = {
    id: 5,
    title: 'TDD',
    description: 'Created by Kent Beck',
    tags: 'XP',
    themes: ['CRAFT' as const],
    createdAt: '2026-12-03T10:00:00.000Z',
    introductionYear: null
}

describe('addGlossTermAction', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should send the fields of the form and announce the saved glose', async () => {
        addGloseMock.mockResolvedValue({ glose: savedGlose, error: null })
        const formData = formDataOf({
            'glose-title': ' TDD ',
            'glose-description': 'Created by Kent Beck',
            'glose-tags': 'XP',
            'glose-theme': 'CRAFT'
        })

        const state = await addGlossTermAction(previousState, formData)

        expect(addGloseMock).toHaveBeenCalledWith({
            title: ' TDD ',
            description: 'Created by Kent Beck',
            tags: 'XP',
            themes: ['CRAFT']
        })
        expect(state).toEqual({ message: 'Nouveau terme TDD ajouté avec succès', error: null })
    })

    it.each([
        ['1974', 1974],
        [' 1974 ', 1974]
    ])('should send the introduction year %j as a number', async (typed, year) => {
        addGloseMock.mockResolvedValue({ glose: savedGlose, error: null })

        await addGlossTermAction(previousState, formDataOf({ 'glose-introduction-year': typed }))

        expect(addGloseMock).toHaveBeenCalledWith(expect.objectContaining({ introductionYear: year }))
    })

    it.each([[''], ['   ']])('should send no introduction year when the field is left empty (%j)', async (typed) => {
        addGloseMock.mockResolvedValue({ glose: savedGlose, error: null })

        await addGlossTermAction(previousState, formDataOf({ 'glose-introduction-year': typed }))

        expect(addGloseMock.mock.calls[0][0]).not.toHaveProperty('introductionYear')
    })

    it('should send a typed text that is not a year as is, so the api explains what is wrong', async () => {
        addGloseMock.mockResolvedValue({ glose: null, error: "L'année d'introduction doit être un nombre entier" })

        const state = await addGlossTermAction(previousState, formDataOf({ 'glose-introduction-year': '19a4' }))

        expect(addGloseMock).toHaveBeenCalledWith(expect.objectContaining({ introductionYear: '19a4' }))
        expect(state).toEqual({ message: null, error: "L'année d'introduction doit être un nombre entier" })
    })

    it('should send every selected theme, and none when no theme is selected', async () => {
        addGloseMock.mockResolvedValue({ glose: savedGlose, error: null })

        await addGlossTermAction(previousState, formDataOf({ 'glose-theme': ['CRAFT', 'TEST'] }))
        await addGlossTermAction(previousState, formDataOf({}))

        expect(addGloseMock).toHaveBeenNthCalledWith(1, expect.objectContaining({ themes: ['CRAFT', 'TEST'] }))
        expect(addGloseMock).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({ title: '', description: '', tags: '', themes: [] })
        )
    })

    it('should give the error of the client to the form', async () => {
        addGloseMock.mockResolvedValue({ glose: null, error: 'Le titre ne doit pas dépasser 100 caractères' })

        expect(await addGlossTermAction(previousState, formDataOf({}))).toEqual({
            message: null,
            error: 'Le titre ne doit pas dépasser 100 caractères'
        })
    })
})
