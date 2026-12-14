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
                introductionYear: null,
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

    it.each([
        ['title', 'Le titre contient un caractère interdit'],
        ['description', 'La description contient un caractère interdit'],
        ['tags', 'Les tags contiennent un caractère interdit']
    ])('should refuse a %s with a NUL character, which PostgreSQL cannot store', (field, message) => {
        expect(createGlose({ ...input, [field]: 'a\u0000b' }, now)).toEqual(err(invalidGlose(message)))
    })

    it('should refuse an unknown theme', () => {
        expect(createGlose({ ...input, themes: ['CRAFT', 'FOO'] }, now)).toEqual(
            err(invalidGlose('Thème inconnu : FOO'))
        )
    })

    it('should cut a long unknown theme in its message', () => {
        expect(createGlose({ ...input, themes: ['A'.repeat(1_000_000)] }, now)).toEqual(
            err(invalidGlose(`Thème inconnu : ${'A'.repeat(30)}…`))
        )
    })

    it.each([[{}], [undefined], [null]])('should not show an unknown theme that is not a text (%j)', (theme) => {
        expect(createGlose({ ...input, themes: ['CRAFT', theme] }, now)).toEqual(err(invalidGlose('Thème inconnu')))
    })

    it('should keep each theme once', () => {
        expect(createGlose({ ...input, themes: ['CRAFT', 'TEST', 'CRAFT'] }, now)).toEqual(
            ok(expect.objectContaining({ themes: ['CRAFT', 'TEST'] }))
        )
    })

    it('should not share its themes with the input', () => {
        const themes = ['CRAFT']
        const result = createGlose({ ...input, themes }, now)

        themes.push('TEST')

        expect(result).toEqual(ok(expect.objectContaining({ themes: ['CRAFT'] })))
    })

    it('should refuse themes that are not a list', () => {
        expect(createGlose({ ...input, themes: 'CRAFT' }, now)).toEqual(
            err(invalidGlose('Les thèmes doivent être une liste'))
        )
    })

    describe('introduction year', () => {
        it('should keep the year the concept was introduced', () => {
            expect(createGlose({ ...input, introductionYear: 1974 }, now)).toEqual(
                ok(expect.objectContaining({ introductionYear: 1974 }))
            )
        })

        it.each([[undefined], [null]])('should accept a glose without year (%s)', (introductionYear) => {
            expect(createGlose({ ...input, introductionYear }, now)).toEqual(
                ok(expect.objectContaining({ introductionYear: null }))
            )
        })

        it('should accept the current year', () => {
            expect(createGlose({ ...input, introductionYear: 2026 }, now)).toEqual(
                ok(expect.objectContaining({ introductionYear: 2026 }))
            )
        })

        it.each([['1974'], [1974.5], [Number.NaN], [Number.POSITIVE_INFINITY], [true]])(
            'should refuse a year that is not a whole number (%s)',
            (introductionYear) => {
                expect(createGlose({ ...input, introductionYear }, now)).toEqual(
                    err(invalidGlose("L'année d'introduction doit être un nombre entier"))
                )
            }
        )

        it.each([[0], [-300]])('should refuse a year below 1 (%s)', (introductionYear) => {
            expect(createGlose({ ...input, introductionYear }, now)).toEqual(
                err(invalidGlose("L'année d'introduction doit être positive"))
            )
        })

        it('should refuse a year after the current one', () => {
            expect(createGlose({ ...input, introductionYear: 2027 }, now)).toEqual(
                err(invalidGlose("L'année d'introduction ne peut pas être dans le futur"))
            )
        })
    })
})
