import { describe, expect, it } from 'vitest'
import { checkFoodItemFields, createFoodItem, FoodItemInput } from '@/src/core/domain/food/NewFoodItem'
import { invalidFoodItem } from '@/src/core/domain/food/food-errors'
import { err, ok } from '@/src/core/shared/result'
import { food } from '@/infra/database/seeds/seeds.json'

const NOW = new Date('2026-12-30T10:00:00.000Z')
const REQUIRED = {
    title: 'Is TDD dead?',
    url: 'https://martinfowler.com/articles/is-tdd-dead/'
}
const COMPLETE = {
    ...REQUIRED,
    description: 'Une série de conversations sur la place du TDD.',
    author: 'Martin Fowler, Kent Beck, David Heinemeier Hansson',
    mediaType: 'VIDEO',
    tags: 'TDD, Conversation',
    themes: ['TEST', 'CRAFT']
}

const check = (overrides: FoodItemInput) => checkFoodItemFields({ ...COMPLETE, ...overrides })

describe('createFoodItem', () => {
    it('should create a food item dated now, created and updated', () => {
        expect(createFoodItem(COMPLETE, NOW)).toEqual(ok({ ...COMPLETE, createdAt: NOW, updatedAt: NOW }))
    })

    it('should create an article with its title and link only', () => {
        expect(createFoodItem(REQUIRED, NOW)).toEqual(
            ok({
                ...REQUIRED,
                description: null,
                author: null,
                mediaType: 'ARTICLE',
                tags: null,
                themes: [],
                createdAt: NOW,
                updatedAt: NOW
            })
        )
    })

    it('should refuse an invalid input', () => {
        expect(createFoodItem({ ...COMPLETE, title: '' }, NOW)).toEqual(
            err(invalidFoodItem('Le titre est obligatoire'))
        )
    })
})

describe('checkFoodItemFields', () => {
    it('should remove the spaces around the texts and normalize the link and the tags', () => {
        expect(
            check({
                title: '  Is TDD dead?\n',
                url: ' https://MartinFowler.com/articles/is-tdd-dead/ ',
                description: ' Une série. ',
                author: ' Martin Fowler ',
                tags: ' TDD , Conversation, TDD '
            })
        ).toEqual(
            ok({
                ...COMPLETE,
                title: 'Is TDD dead?',
                description: 'Une série.',
                author: 'Martin Fowler',
                tags: 'TDD, Conversation'
            })
        )
    })

    it.each([null, undefined, '', '  '])('should leave out an empty description, author and tags (%j)', (empty) => {
        expect(check({ description: empty, author: empty, tags: empty })).toEqual(
            ok({ ...COMPLETE, description: null, author: null, tags: null })
        )
    })

    it.each([null, undefined, '', '  '])('should require a title (%j)', (title) => {
        expect(check({ title })).toEqual(err(invalidFoodItem('Le titre est obligatoire')))
    })

    it.each([null, undefined, '', '  '])('should require a link (%j)', (url) => {
        expect(check({ url })).toEqual(err(invalidFoodItem('Le lien est obligatoire')))
    })

    it('should refuse a link that cannot be read', () => {
        expect(check({ url: 'martinfowler.com' })).toEqual(err(invalidFoodItem('Le lien est invalide')))
    })

    it.each(['javascript:alert(1)', 'ftp://example.com/a', 'mailto:someone@example.com'])(
        'should refuse the link %s',
        (url) => {
            expect(check({ url })).toEqual(err(invalidFoodItem('Le lien doit commencer par http:// ou https://')))
        }
    )

    it.each([
        ['title', 300, 'Le titre ne doit pas dépasser 300 caractères'],
        ['description', 2000, 'La description ne doit pas dépasser 2000 caractères'],
        ['author', 200, "L'auteur ne doit pas dépasser 200 caractères"],
        ['tags', 200, 'Les tags ne doivent pas dépasser 200 caractères']
    ] as const)('should refuse a %s longer than %i characters', (field, max, message) => {
        expect(check({ [field]: 'é'.repeat(max + 1) })).toEqual(err(invalidFoodItem(message)))
        expect(check({ [field]: '🍕'.repeat(max) }).ok).toBe(true)
    })

    it('should refuse a link longer than 2000 characters', () => {
        expect(check({ url: `https://example.com/${'a'.repeat(1981)}` })).toEqual(
            err(invalidFoodItem('Le lien ne doit pas dépasser 2000 caractères'))
        )
        expect(check({ url: `https://example.com/${'a'.repeat(1980)}` }).ok).toBe(true)
    })

    it.each([
        ['title', 'Le titre contient un caractère interdit'],
        ['description', 'La description contient un caractère interdit'],
        ['author', "L'auteur contient un caractère interdit"],
        ['tags', 'Les tags contiennent un caractère interdit']
    ] as const)('should refuse a NUL character in the %s', (field, message) => {
        expect(check({ [field]: 'a\u0000b' })).toEqual(err(invalidFoodItem(message)))
    })

    it('should refuse an unknown media type', () => {
        expect(check({ mediaType: 'BOOK' })).toEqual(err(invalidFoodItem('Type de média inconnu')))
    })

    it('should refuse an unknown theme', () => {
        expect(check({ themes: ['COOKING'] })).toEqual(err(invalidFoodItem('Thème inconnu : COOKING')))
    })

    it('should keep each theme once', () => {
        expect(check({ themes: ['TEST', 'TEST'] })).toEqual(ok({ ...COMPLETE, themes: ['TEST'] }))
    })
})

describe('food links of the seeds', () => {
    it('should accept every food link of the seeds, with the media type the TypeScript seed gives it', () => {
        const refused = food.filter((link) => !createFoodItem({ ...link, mediaType: link.media_type }, NOW).ok)

        expect(food.length).toBeGreaterThan(0)
        expect(refused).toEqual([])
    })
})
