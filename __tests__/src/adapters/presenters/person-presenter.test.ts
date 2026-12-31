import { describe, expect, it } from 'vitest'
import { toPersonDto } from '@/src/adapters/presenters/person-presenter'
import { aPerson } from '@/__tests__/fakes/in-memory-person-repository'

describe('toPersonDto', () => {
    it('should expose the fields of the person, with the creation date as an ISO string', () => {
        expect(toPersonDto(aPerson({ id: 3 }))).toStrictEqual({
            id: 3,
            firstName: 'Ada',
            lastName: 'Lovelace',
            nickname: 'ada_codes',
            blogUrl: 'https://ada.example.com/',
            linkedinUrl: 'https://linkedin.example.com/in/ada',
            biography: 'Wrote the first published program.',
            yearOfBirth: 1815,
            tags: 'Pioneer, Math',
            themes: ['COMPUTER_SCIENCE'],
            createdAt: '2026-11-24T10:00:00.000Z'
        })
    })

    it('should keep a missing creation date null', () => {
        expect(toPersonDto(aPerson({ createdAt: null })).createdAt).toBeNull()
    })
})
