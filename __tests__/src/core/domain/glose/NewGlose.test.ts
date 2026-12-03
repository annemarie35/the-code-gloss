import { describe, expect, it } from 'vitest'
import { createGlose } from '@/src/core/domain/glose/NewGlose'
import { invalidGlose } from '@/src/core/domain/glose/glose-errors'
import { err, ok } from '@/src/core/shared/result'

describe('createGlose', () => {
    const now = new Date('2026-12-03T10:00:00.000Z')
    const input = {
        title: 'Mechanical sympathy',
        description: 'Write code that works with the hardware, not against it.',
        tags: 'performance, hardware',
        themes: ['SOFTWARE_ENGINEERING', 'CRAFT']
    }

    it('should create a glose with its fields, its themes and the creation date', () => {
        expect(createGlose(input, now)).toEqual(
            ok({
                title: 'Mechanical sympathy',
                description: 'Write code that works with the hardware, not against it.',
                tags: 'performance, hardware',
                themes: ['SOFTWARE_ENGINEERING', 'CRAFT'],
                createdAt: now
            })
        )
    })

    it('should trim the title, the description and the tags', () => {
        const result = createGlose(
            { ...input, title: '  Mechanical sympathy \n', description: ' Hardware. ', tags: '\tperformance ' },
            now
        )

        expect(result).toEqual(
            ok(expect.objectContaining({ title: 'Mechanical sympathy', description: 'Hardware.', tags: 'performance' }))
        )
    })

    it('should accept a glose without themes, as the API does today', () => {
        const { themes: _, ...withoutThemes } = input

        expect(createGlose(withoutThemes, now)).toEqual(ok(expect.objectContaining({ themes: [] })))
    })

    it('should accept an empty list of themes', () => {
        expect(createGlose({ ...input, themes: [] }, now)).toEqual(ok(expect.objectContaining({ themes: [] })))
    })

    it.each([
        ['title', 'Le titre est obligatoire'],
        ['description', 'La description est obligatoire'],
        ['tags', 'Les tags sont obligatoires']
    ])('should refuse an empty %s', (field, message) => {
        expect(createGlose({ ...input, [field]: '  ' }, now)).toEqual(err(invalidGlose(message)))
    })

    it.each([
        ['title', 'Le titre est obligatoire'],
        ['description', 'La description est obligatoire'],
        ['tags', 'Les tags sont obligatoires']
    ])('should refuse a missing or non text %s', (field, message) => {
        expect(createGlose({ ...input, [field]: undefined }, now)).toEqual(err(invalidGlose(message)))
        expect(createGlose({ ...input, [field]: 42 }, now)).toEqual(err(invalidGlose(message)))
    })

    it.each([
        ['title', 100, 'Le titre ne doit pas dépasser 100 caractères'],
        ['description', 500, 'La description ne doit pas dépasser 500 caractères'],
        ['tags', 200, 'Les tags ne doivent pas dépasser 200 caractères']
    ])('should refuse a %s longer than its column (%i characters)', (field, max, message) => {
        expect(createGlose({ ...input, [field]: 'a'.repeat(max + 1) }, now)).toEqual(err(invalidGlose(message)))
    })

    it.each([
        ['title', 100],
        ['description', 500],
        ['tags', 200]
    ])('should accept a %s of exactly %i characters', (field, max) => {
        expect(createGlose({ ...input, [field]: 'a'.repeat(max) }, now).ok).toBe(true)
    })

    it('should count characters as PostgreSQL does, so that an emoji counts once', () => {
        expect(createGlose({ ...input, title: '🚀'.repeat(100) }, now).ok).toBe(true)
    })

    it('should check the length once the text is trimmed', () => {
        expect(createGlose({ ...input, title: ` ${'a'.repeat(100)} ` }, now).ok).toBe(true)
    })

    it('should refuse an unknown theme', () => {
        expect(createGlose({ ...input, themes: ['CRAFT', 'FOO'] }, now)).toEqual(
            err(invalidGlose('Thème inconnu : FOO'))
        )
    })

    it('should refuse themes that are not a list', () => {
        expect(createGlose({ ...input, themes: 'CRAFT' }, now)).toEqual(
            err(invalidGlose('Les thèmes doivent être une liste'))
        )
    })
})
