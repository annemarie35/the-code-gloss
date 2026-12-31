import { describe, expect, it } from 'vitest'
import { BookInput, checkBookFields, createBook } from '@/src/core/domain/book/NewBook'
import { invalidBook, invalidIsbn } from '@/src/core/domain/book/book-errors'
import { err, ok } from '@/src/core/shared/result'
import { books } from '@/infra/database/seeds/seeds.json'

const NOW = new Date('2026-12-31T10:00:00.000Z')
const REQUIRED = { isbn: '9780321125217', title: 'Domain-Driven Design' }
const COMPLETE = {
    ...REQUIRED,
    subtitle: 'Tackling Complexity in the Heart of Software',
    authors: 'Eric Evans',
    publisher: 'Addison-Wesley',
    publishedYear: 2003,
    pageCount: 529,
    note: 'The blue book.',
    tags: 'DDD, Modeling',
    themes: ['DESIGN']
}

const check = (overrides: BookInput) => checkBookFields({ ...COMPLETE, ...overrides })

describe('createBook', () => {
    it('should create a book dated now, created and updated', () => {
        expect(createBook(COMPLETE, NOW)).toEqual(ok({ ...COMPLETE, createdAt: NOW, updatedAt: NOW }))
    })

    it('should create a book with its ISBN and title only', () => {
        expect(createBook(REQUIRED, NOW)).toEqual(
            ok({
                ...REQUIRED,
                subtitle: null,
                authors: null,
                publisher: null,
                publishedYear: null,
                pageCount: null,
                note: null,
                tags: null,
                themes: [],
                createdAt: NOW,
                updatedAt: NOW
            })
        )
    })

    it('should refuse an invalid input', () => {
        expect(createBook({ ...COMPLETE, title: '' }, NOW)).toEqual(err(invalidBook('The title is required')))
    })
})

describe('checkBookFields', () => {
    it('should store the ISBN as an ISBN-13', () => {
        expect(check({ isbn: '0-321-12521-5' })).toEqual(ok({ ...COMPLETE, isbn: '9780321125217' }))
    })

    it('should refuse an invalid ISBN with its own error', () => {
        expect(check({ isbn: '9780321125218' })).toEqual(err(invalidIsbn('The check digit of the ISBN is wrong')))
    })

    it('should remove the spaces around the texts and normalize the tags', () => {
        expect(
            check({
                title: '  Domain-Driven Design\n',
                subtitle: ' Tackling Complexity in the Heart of Software ',
                authors: ' Eric Evans ',
                publisher: ' Addison-Wesley ',
                note: ' The blue book. ',
                tags: ' DDD , Modeling, DDD '
            })
        ).toEqual(ok(COMPLETE))
    })

    it('should turn empty optional texts and missing numbers into null', () => {
        expect(
            check({
                subtitle: ' ',
                authors: '',
                publisher: null,
                note: undefined,
                tags: ' , ',
                publishedYear: null,
                pageCount: undefined
            })
        ).toEqual(
            ok({
                ...COMPLETE,
                subtitle: null,
                authors: null,
                publisher: null,
                note: null,
                tags: null,
                publishedYear: null,
                pageCount: null
            })
        )
    })

    it('should remove the duplicate themes', () => {
        expect(check({ themes: ['DESIGN', 'DESIGN', 'CRAFT'] })).toEqual(
            ok({ ...COMPLETE, themes: ['DESIGN', 'CRAFT'] })
        )
    })

    it.each([
        [{ title: '   ' }, 'The title is required'],
        [{ title: 'a'.repeat(301) }, 'The title must not exceed 300 characters'],
        [{ subtitle: 'a'.repeat(301) }, 'The subtitle must not exceed 300 characters'],
        [{ authors: 'a'.repeat(301) }, 'The authors must not exceed 300 characters'],
        [{ publisher: 'a'.repeat(201) }, 'The publisher must not exceed 200 characters'],
        [{ note: 'a'.repeat(2001) }, 'The note must not exceed 2000 characters'],
        [{ tags: 'a'.repeat(201) }, 'The tags must not exceed 200 characters'],
        [{ title: 'Domain\u0000Driven' }, 'The title contains a forbidden character'],
        [{ note: 'blue\u0000book' }, 'The note contains a forbidden character'],
        [{ authors: 'Eric\u0000Evans' }, 'The authors contain a forbidden character'],
        [{ publishedYear: 999 }, 'The year must be a whole number between 1000 and 9999'],
        [{ publishedYear: 10000 }, 'The year must be a whole number between 1000 and 9999'],
        [{ publishedYear: 2003.5 }, 'The year must be a whole number between 1000 and 9999'],
        [{ pageCount: 0 }, 'The page count must be a whole number between 1 and 99999'],
        [{ pageCount: 100000 }, 'The page count must be a whole number between 1 and 99999'],
        [{ pageCount: 52.9 }, 'The page count must be a whole number between 1 and 99999'],
        [{ themes: ['NOT_A_THEME'] }, 'The themes must be known themes']
    ])('should refuse %j: %s', (overrides, message) => {
        expect(check(overrides as BookInput)).toEqual(err(invalidBook(message)))
    })

    it('should count the characters, not the UTF-16 code units', () => {
        expect(check({ title: '📘'.repeat(300) })).toEqual(ok({ ...COMPLETE, title: '📘'.repeat(300) }))
    })
})

describe('books of the seeds', () => {
    it('should accept every book of the seeds, with the year and the page count the TypeScript seed gives it', () => {
        const refused = books.filter(
            (book) => !createBook({ ...book, publishedYear: book.published_year, pageCount: book.page_count }, NOW).ok
        )

        expect(books.length).toBeGreaterThan(0)
        expect(refused).toEqual([])
    })
})
