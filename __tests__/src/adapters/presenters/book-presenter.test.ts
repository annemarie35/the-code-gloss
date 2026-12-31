import { describe, expect, it } from 'vitest'
import { toBookDto } from '@/src/adapters/presenters/book-presenter'
import { aBook } from '@/__tests__/fakes/in-memory-book-repository'

describe('toBookDto', () => {
    it('should give the fields, the dates as ISO texts and no cover address without a cover', () => {
        expect(toBookDto(aBook({ id: 3 }))).toEqual({
            id: 3,
            isbn: '9780321125217',
            title: 'Domain-Driven Design',
            subtitle: 'Tackling Complexity in the Heart of Software',
            authors: 'Eric Evans',
            publisher: 'Addison-Wesley',
            publishedYear: 2003,
            pageCount: 529,
            note: 'The blue book.',
            tags: 'DDD',
            themes: ['DDD'],
            coverUrl: null,
            createdAt: '2026-12-30T10:00:00.000Z',
            updatedAt: '2026-12-30T10:00:00.000Z'
        })
    })

    it('should give a cover address that changes with each update', () => {
        const updatedAt = new Date('2026-12-31T10:00:00.000Z')

        expect(toBookDto(aBook({ id: 3, hasCover: true, updatedAt })).coverUrl).toBe(
            `/api/books/3/cover?v=${updatedAt.getTime()}`
        )
    })
})
