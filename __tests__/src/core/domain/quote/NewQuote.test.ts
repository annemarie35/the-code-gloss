import { describe, expect, it } from 'vitest'
import { createQuote, QuoteInput } from '@/src/core/domain/quote/NewQuote'
import { invalidQuote } from '@/src/core/domain/quote/quote-errors'
import { err, ok } from '@/src/core/shared/result'
import { quotes } from '@/infra/database/seeds/seeds.json'

const NOW = new Date('2026-12-22T10:00:00.000Z')
const REQUIRED = {
    text: "Le seul moyen d'apprendre un nouveau langage de programmation est d'écrire des programmes avec.",
    author: 'Dennis Ritchie, créateur du langage C'
}
const COMPLETE = {
    ...REQUIRED,
    source: 'The C Programming Language',
    year: 1978,
    tags: 'C, Langage',
    themes: ['COMPUTER_SCIENCE', 'CRAFT']
}

const create = (overrides: QuoteInput) => createQuote({ ...COMPLETE, ...overrides }, NOW)

describe('createQuote', () => {
    it('should create a quote with the given date', () => {
        expect(createQuote(COMPLETE, NOW)).toEqual(ok({ ...COMPLETE, createdAt: NOW }))
    })

    it('should create a quote with its text and author only', () => {
        expect(createQuote(REQUIRED, NOW)).toEqual(
            ok({ ...REQUIRED, source: null, year: null, tags: null, themes: [], createdAt: NOW })
        )
    })

    it('should remove the spaces around the texts', () => {
        const padded = {
            text: `  ${REQUIRED.text}\n`,
            author: ' Dennis Ritchie, créateur du langage C ',
            source: ' The C Programming Language ',
            year: 1978,
            tags: ' C, Langage ',
            themes: ['COMPUTER_SCIENCE', 'CRAFT']
        }

        expect(createQuote(padded, NOW)).toEqual(ok({ ...COMPLETE, createdAt: NOW }))
    })

    it.each([undefined, null])('should turn a year given as %j into null', (year) => {
        expect(create({ year })).toEqual(ok(expect.objectContaining({ year: null })))
    })

    it.each([undefined, null, '', '   '])('should turn a source given as %j into null', (source) => {
        expect(create({ source })).toEqual(ok(expect.objectContaining({ source: null })))
    })

    describe('tags', () => {
        it.each([undefined, null, '', '   ', ' , ,, '])('should turn tags given as %j into null', (tags) => {
            expect(create({ tags })).toEqual(ok(expect.objectContaining({ tags: null })))
        })

        it('should keep each tag once, in the order first given', () => {
            expect(create({ tags: 'Code, Craft, Code' })).toEqual(ok(expect.objectContaining({ tags: 'Code, Craft' })))
        })

        it('should remove the spaces around each tag and the empty ones, and join them with a comma and a space', () => {
            expect(create({ tags: ' Code ,Craft,, Legacy ' })).toEqual(
                ok(expect.objectContaining({ tags: 'Code, Craft, Legacy' }))
            )
        })

        it('should keep tags that differ only by case, as they were typed', () => {
            expect(create({ tags: 'Code, code' })).toEqual(ok(expect.objectContaining({ tags: 'Code, code' })))
        })

        it('should count the length of the tags once joined', () => {
            const tags = Array.from({ length: 45 }, (_, index) => `t${String(index).padStart(2, '0')}`).join(',')

            expect(create({ tags })).toEqual(err(invalidQuote('Les tags ne doivent pas dépasser 200 caractères')))
        })

        it('should accept repeated tags whose single copies fit in 200 characters', () => {
            const tag = 'a'.repeat(150)

            expect(create({ tags: `${tag}, ${tag}` })).toEqual(ok(expect.objectContaining({ tags: tag })))
        })
    })

    describe('themes', () => {
        it.each([undefined, null])('should turn themes given as %j into an empty list', (themes) => {
            expect(create({ themes })).toEqual(ok(expect.objectContaining({ themes: [] })))
        })

        it('should keep each theme once', () => {
            expect(create({ themes: ['CRAFT', 'TEST', 'CRAFT'] })).toEqual(
                ok(expect.objectContaining({ themes: ['CRAFT', 'TEST'] }))
            )
        })

        it('should refuse an unknown theme', () => {
            expect(create({ themes: ['CRAFT', 'FOO'] })).toEqual(err(invalidQuote('Thème inconnu : FOO')))
        })
    })

    describe.each([
        ['text', 'Le texte est obligatoire'],
        ['author', "L'auteur est obligatoire"]
    ])('required field %s', (field, message) => {
        it.each([undefined, null, '', '   ', '\n\t'])('should refuse %j', (value) => {
            expect(create({ [field]: value })).toEqual(err(invalidQuote(message)))
        })
    })

    describe.each([
        ['text', 2000, 'Le texte ne doit pas dépasser 2000 caractères'],
        ['author', 200, "L'auteur ne doit pas dépasser 200 caractères"],
        ['source', 500, 'La source ne doit pas dépasser 500 caractères'],
        ['tags', 200, 'Les tags ne doivent pas dépasser 200 caractères']
    ])('length of %s', (field, max, message) => {
        it('should accept the longest text, counted in characters like PostgreSQL', () => {
            const longest = '😀'.repeat(max)

            expect(create({ [field]: longest })).toEqual(ok(expect.objectContaining({ [field]: longest })))
        })

        it('should refuse one character more', () => {
            expect(create({ [field]: 'a'.repeat(max + 1) })).toEqual(err(invalidQuote(message)))
        })
    })

    it.each([
        ['text', 'Le texte contient un caractère interdit'],
        ['author', "L'auteur contient un caractère interdit"],
        ['source', 'La source contient un caractère interdit'],
        ['tags', 'Les tags contiennent un caractère interdit']
    ])('should refuse in %s the NUL character, which PostgreSQL cannot store', (field, message) => {
        expect(create({ [field]: 'a\u0000b' })).toEqual(err(invalidQuote(message)))
    })

    describe('year', () => {
        it.each([1, 1978, 2026])('should accept %d', (year) => {
            expect(create({ year })).toEqual(ok(expect.objectContaining({ year })))
        })

        it.each([1978.5, NaN, Infinity])('should refuse %d, which is not a whole number', (year) => {
            expect(create({ year })).toEqual(err(invalidQuote("L'année doit être un nombre entier")))
        })

        it.each([0, -428])('should refuse %d, which is not positive', (year) => {
            expect(create({ year })).toEqual(err(invalidQuote("L'année doit être positive")))
        })

        it.each([2027, 99999])('should refuse %d, which is in the future', (year) => {
            expect(create({ year })).toEqual(err(invalidQuote("L'année ne peut pas être dans le futur")))
        })

        describe('on the evening of 31 December in UTC, already 1 January further east', () => {
            const newYearsEve = new Date('2026-12-31T23:30:00.000Z')

            it('should accept the year that has begun somewhere', () => {
                expect(createQuote({ ...COMPLETE, year: 2027 }, newYearsEve).ok).toBe(true)
            })

            it('should refuse the year after', () => {
                expect(createQuote({ ...COMPLETE, year: 2028 }, newYearsEve)).toEqual(
                    err(invalidQuote("L'année ne peut pas être dans le futur"))
                )
            })
        })
    })

    it('should accept every quote of the seeds', () => {
        const refused = quotes.filter((quote) => !createQuote(quote, new Date('2026-12-23T10:00:00.000Z')).ok)

        expect(quotes.length).toBeGreaterThan(0)
        expect(refused).toEqual([])
    })
})
