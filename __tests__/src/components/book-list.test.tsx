import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BookList, { shownCount } from '@/src/components/book-list'
import { toBookDto } from '@/src/adapters/presenters/book-presenter'
import { aBook } from '@/__tests__/fakes/in-memory-book-repository'

const DDD = toBookDto(aBook({ id: 1, themes: ['DDD'] }))
const TDD = toBookDto(aBook({ id: 2, isbn: '9780321146533', title: 'Test-Driven Development', themes: ['TEST'] }))

describe('BookList', () => {
    it('should count the books shown', () => {
        expect(shownCount(0)).toBe('No books shown')
        expect(shownCount(1)).toBe('1 book shown')
        expect(shownCount(2)).toBe('2 books shown')
    })

    it('should list the books under a heading that counts them, with a link to the form', () => {
        render(<BookList loading={false} books={[DDD, TDD]} error="" />)

        expect(screen.getByRole('heading', { level: 1, name: 'Books (2)' })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'Add a book' })).toHaveAttribute(
            'href',
            '/books#add-book-section-heading'
        )
        const list = screen.getByRole('list', { name: '' })
        expect(within(list).getAllByRole('article')).toHaveLength(2)
    })

    it('should say when there is no book yet', () => {
        render(<BookList loading={false} books={[]} error="" />)

        expect(screen.getByText('No books yet')).toBeInTheDocument()
    })

    it('should say that the books are loading, or why they could not be', () => {
        const { rerender } = render(<BookList loading={true} books={[]} error="" />)
        expect(screen.getByText('Loading the books')).toBeInTheDocument()

        rerender(<BookList loading={false} books={[]} error="The books could not be loaded" />)
        expect(screen.getByText('The books could not be loaded')).toBeInTheDocument()
    })

    it('should filter the books by theme and announce how many are shown', async () => {
        render(<BookList loading={false} books={[DDD, TDD]} error="" />)

        await userEvent.click(screen.getByRole('button', { name: /TEST/ }))

        expect(screen.getByRole('heading', { level: 1, name: 'Books (1)' })).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent('1 book shown')
        expect(screen.queryByRole('heading', { level: 2, name: 'Domain-Driven Design' })).not.toBeInTheDocument()
    })

    it('should open the edit dialog for a book', async () => {
        render(<BookList loading={false} books={[DDD]} error="" onSaved={vi.fn()} onDelete={vi.fn()} />)

        await userEvent.click(screen.getByRole('button', { name: 'Edit the book “Domain-Driven Design”' }))

        expect(screen.getByRole('dialog', { name: 'Edit the book' })).toBeInTheDocument()
    })
})
