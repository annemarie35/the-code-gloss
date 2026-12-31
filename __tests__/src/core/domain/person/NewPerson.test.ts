import { describe, expect, it } from 'vitest'
import { createPerson, PersonInput } from '@/src/core/domain/person/NewPerson'
import { invalidPerson } from '@/src/core/domain/person/person-errors'
import { err, ok } from '@/src/core/shared/result'
import { people } from '@/infra/database/seeds/seeds.json'
import { THEMES } from '@/src/core/domain/theme/Theme'

const NOW = new Date('2026-12-08T10:00:00.000Z')
const REQUIRED = { firstName: 'Ada', lastName: 'Lovelace', tags: 'Pioneer' }
const COMPLETE = {
    ...REQUIRED,
    nickname: 'ada_codes',
    blogUrl: 'https://ada.example.com',
    linkedinUrl: 'http://linkedin.example.com/in/ada',
    biography: 'Wrote the first published program.',
    yearOfBirth: 1815,
    themes: ['COMPUTER_SCIENCE', 'CRAFT']
}

const create = (overrides: PersonInput) => createPerson({ ...COMPLETE, ...overrides }, NOW)
const url = (length: number) => 'https://a.example/'.padEnd(length, 'a')

describe('createPerson', () => {
    it('should create a person with the given date', () => {
        expect(createPerson(COMPLETE, NOW)).toEqual(ok({ ...COMPLETE, createdAt: NOW }))
    })

    it('should remove the spaces around the texts', () => {
        const padded = {
            firstName: '  Ada ',
            lastName: ' Lovelace ',
            nickname: ' ada_codes ',
            blogUrl: ' https://ada.example.com ',
            linkedinUrl: ' http://linkedin.example.com/in/ada ',
            biography: ' Wrote the first published program.\n',
            tags: ' Pioneer ',
            yearOfBirth: 1815,
            themes: ['COMPUTER_SCIENCE', 'CRAFT']
        }

        expect(createPerson(padded, NOW)).toEqual(ok({ ...COMPLETE, createdAt: NOW }))
    })

    it.each([undefined, null, '', '   '])('should turn the optional fields given as %j into null', (empty) => {
        const input = { ...REQUIRED, nickname: empty, blogUrl: empty, linkedinUrl: empty, biography: empty }

        expect(createPerson(input, NOW)).toEqual(
            ok({
                ...REQUIRED,
                nickname: null,
                blogUrl: null,
                linkedinUrl: null,
                biography: null,
                yearOfBirth: null,
                themes: [],
                createdAt: NOW
            })
        )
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

        it('should accept every theme at once', () => {
            expect(create({ themes: THEMES })).toEqual(ok(expect.objectContaining({ themes: [...THEMES] })))
        })

        it('should refuse an unknown theme', () => {
            expect(create({ themes: ['CRAFT', 'FOO'] })).toEqual(err(invalidPerson('Thème inconnu : FOO')))
        })
    })

    describe.each([
        ['firstName', 'Le prénom est obligatoire'],
        ['lastName', 'Le nom est obligatoire'],
        ['tags', 'Les tags sont obligatoires']
    ])('required field %s', (field, message) => {
        it.each([undefined, null, '', '   '])('should refuse %j', (value) => {
            expect(create({ [field]: value })).toEqual(err(invalidPerson(message)))
        })
    })

    describe.each([
        ['firstName', 100, 'Le prénom ne doit pas dépasser 100 caractères'],
        ['lastName', 100, 'Le nom ne doit pas dépasser 100 caractères'],
        ['nickname', 100, 'Le pseudo ne doit pas dépasser 100 caractères'],
        ['biography', 2000, 'La biographie ne doit pas dépasser 2000 caractères'],
        ['tags', 200, 'Les tags ne doivent pas dépasser 200 caractères']
    ])('length of %s', (field, max, message) => {
        it('should accept the longest text, counted in characters like PostgreSQL', () => {
            const longest = '😀'.repeat(max)

            expect(create({ [field]: longest })).toEqual(ok(expect.objectContaining({ [field]: longest })))
        })

        it('should refuse one character more', () => {
            expect(create({ [field]: 'a'.repeat(max + 1) })).toEqual(err(invalidPerson(message)))
        })
    })

    it.each([
        ['firstName', 'Le prénom contient un caractère interdit'],
        ['lastName', 'Le nom contient un caractère interdit'],
        ['nickname', 'Le pseudo contient un caractère interdit'],
        ['biography', 'La biographie contient un caractère interdit'],
        ['tags', 'Les tags contiennent un caractère interdit']
    ])('should refuse in %s the NUL character, which PostgreSQL cannot store', (field, message) => {
        expect(create({ [field]: 'a\u0000b' })).toEqual(err(invalidPerson(message)))
    })

    describe.each([
        ['blogUrl', "L'URL du blog"],
        ['linkedinUrl', "L'URL LinkedIn"]
    ])('%s', (field, label) => {
        it('should accept 500 characters and refuse one more', () => {
            expect(create({ [field]: url(500) }).ok).toBe(true)
            expect(create({ [field]: url(501) })).toEqual(
                err(invalidPerson(`${label} ne doit pas dépasser 500 caractères`))
            )
        })

        it.each([
            'ada.example.com',
            'javascript:alert(1)',
            'ftp://ada.example.com',
            'https://',
            'https:ada.example.com',
            'data:text/html,a'
        ])('should refuse %s, since the page makes a link of it', (value) => {
            expect(create({ [field]: value })).toEqual(
                err(invalidPerson(`${label} doit être une adresse complète, commençant par http:// ou https://`))
            )
        })

        it('should refuse the NUL character', () => {
            expect(create({ [field]: 'https://a.example/\u0000' })).toEqual(
                err(invalidPerson(`${label} contient un caractère interdit`))
            )
        })
    })

    describe('yearOfBirth', () => {
        it.each([-32768, -428, 0, 1815, 2026])('should accept %d', (yearOfBirth) => {
            expect(create({ yearOfBirth })).toEqual(ok(expect.objectContaining({ yearOfBirth })))
        })

        it.each([2027, 99999, -32769, 1815.5, NaN, Infinity])('should refuse %d', (yearOfBirth) => {
            expect(create({ yearOfBirth })).toEqual(err(invalidPerson("L'année de naissance est invalide")))
        })

        describe('on the evening of 31 December in UTC, already 1 January further east', () => {
            const newYearsEve = new Date('2026-12-31T23:30:00.000Z')

            it('should accept the year that has begun somewhere', () => {
                expect(createPerson({ ...COMPLETE, yearOfBirth: 2027 }, newYearsEve).ok).toBe(true)
            })

            it('should refuse the year after', () => {
                expect(createPerson({ ...COMPLETE, yearOfBirth: 2028 }, newYearsEve)).toEqual(
                    err(invalidPerson("L'année de naissance est invalide"))
                )
            })
        })
    })

    it('should accept every person of the seeds', () => {
        const refused = people.filter(
            (person) =>
                !createPerson(
                    {
                        firstName: person.first_name,
                        lastName: person.last_name,
                        nickname: person.nickname,
                        blogUrl: person.blog_url,
                        linkedinUrl: person.linkedin_url,
                        biography: person.biography,
                        yearOfBirth: person.year_of_birth,
                        tags: person.tags,
                        themes: person.themes
                    },
                    NOW
                ).ok
        )

        expect(people.length).toBeGreaterThan(0)
        expect(refused).toEqual([])
    })

    it('should give every person of the seeds one to three themes', () => {
        const outOfRange = people.filter((person) => person.themes.length < 1 || person.themes.length > 3)

        expect(outOfRange).toEqual([])
    })
})
