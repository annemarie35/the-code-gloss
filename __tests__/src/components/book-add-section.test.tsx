import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BookAddSection, { prefillOf } from '@/src/components/book-add-section'
import { toBookDto } from '@/src/adapters/presenters/book-presenter'
import { aBook } from '@/__tests__/fakes/in-memory-book-repository'
import { someBookMetadata } from '@/__tests__/fakes/fake-book-metadata-provider'

const SAVED = toBookDto(aBook({ id: 4 }))
const answer = (status: number, body: unknown) =>
    vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) })
const titleField = () => screen.getByRole('textbox', { name: 'Title' })

describe('BookAddSection', () => {
    it('should give the form the data found, cover address included', () => {
        expect(prefillOf(someBookMetadata())).toEqual({
            isbn: '9780321125217',
            title: 'Domain-Driven Design',
            subtitle: 'Tackling Complexity in the Heart of Software',
            authors: 'Eric Evans',
            publisher: 'Addison-Wesley',
            publishedYear: 2003,
            pageCount: 529,
            coverUrl: 'https://covers.openlibrary.org/b/id/240727-M.jpg'
        })
    })

    it('should be a section named Add a book', () => {
        render(<BookAddSection />)

        expect(screen.getByRole('region', { name: 'Add a book' })).toBeInTheDocument()
    })

    it('should prefill the form with the book found, then empty it once the book is added', async () => {
        global.fetch = answer(200, { message: 'Found: Domain-Driven Design', book: someBookMetadata() })
        const onSaved = vi.fn()
        render(<BookAddSection onSaved={onSaved} />)

        await userEvent.type(screen.getAllByRole('textbox', { name: 'ISBN' })[0], '9780321125217')
        await userEvent.click(screen.getByRole('button', { name: 'Look up' }))

        expect(await screen.findByDisplayValue('Domain-Driven Design')).toBe(titleField())
        expect(titleField()).toHaveFocus()

        global.fetch = answer(201, { message: 'Book added', book: SAVED })
        await userEvent.click(screen.getByRole('button', { name: 'Add the book' }))

        expect(await screen.findByText('Book “Domain-Driven Design” added')).toHaveAttribute('role', 'status')
        expect(onSaved).toHaveBeenCalledExactlyOnceWith(SAVED)
        expect(titleField()).toHaveValue('')
    })
})
