import { describe, expect, it } from 'vitest'
import { toGloseDto } from '@/src/adapters/presenters/glose-presenter'
import { aGlose } from '@/__tests__/fakes/in-memory-glose-repository'

describe('toGloseDto', () => {
    it('should expose the fields of the glose, with its creation date as createdAt and its introduction year as introductionYear', () => {
        expect(toGloseDto(aGlose({ id: 3, themes: ['CRAFT', 'TEST'], introduction_year: 2008 }))).toEqual({
            id: 3,
            title: 'Mechanical sympathy',
            description: 'Write code that works with the hardware, not against it.',
            tags: 'performance, hardware',
            themes: ['CRAFT', 'TEST'],
            createdAt: '2026-11-24T10:00:00.000Z',
            introductionYear: 2008
        })
    })

    it('should expose a missing introduction year as null', () => {
        expect(toGloseDto(aGlose({ introduction_year: null })).introductionYear).toBeNull()
    })
})
