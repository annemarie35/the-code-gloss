import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BooksPage from '@/src/pages/books'
import { addBook, deleteBook, listBooks, lookUpBook, updateBook } from '@/src/client/api/books-api'
import { toBookDto } from '@/src/adapters/presenters/book-presenter'
import { aBook } from '@/__tests__/fakes/in-memory-book-repository'
import type { PropsWithChildren } from 'react'

vi.mock('next/head', () => ({ default: ({ children }: PropsWithChildren) => <>{children}</> }))
vi.mock('@/src/client/api/books-api', () => ({
    lookUpBook: vi.fn(),
    listBooks: vi.fn(),
    addBook: vi.fn(),
    updateBook: vi.fn(),
    deleteBook: vi.fn()
}))

const DDD = toBookDto(aBook({ id: 1 }))
const TDD = toBookDto(aBook({ id: 2, isbn: '9780321146533', title: 'Test-Driven Development' }))

const precedes = (first: HTMLElement, second: HTMLElement) =>
    Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('Books page', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.mocked(listBooks).mockResolvedValue({ books: [DDD], error: null })
        vi.mocked(deleteBook).mockResolvedValue({ error: null })
        vi.mocked(lookUpBook).mockResolvedValue({ book: null, error: 'not used' })
        vi.mocked(updateBook).mockResolvedValue({ book: null, error: 'not used' })
    })

    it('should name the page Books', () => {
        render(<BooksPage />)

        expect(document.title).toBe('Books · The Code Gloss')
    })

    it('should show the books, then the section to add one', async () => {
        render(<BooksPage />)

        const heading = await screen.findByRole('heading', { level: 1, name: 'Books (1)' })
        expect(precedes(heading, screen.getByRole('region', { name: 'Add a book' }))).toBe(true)
        expect(screen.getByRole('heading', { level: 2, name: 'Domain-Driven Design' })).toBeInTheDocument()
    })

    it('should tell why the books could not be loaded', async () => {
        vi.mocked(listBooks).mockResolvedValue({ books: [], error: 'The books could not be loaded' })
        render(<BooksPage />)

        expect(await screen.findByText('The books could not be loaded')).toBeInTheDocument()
    })

    it('should read the books again once one is added', async () => {
        vi.mocked(addBook).mockResolvedValue({ book: TDD, error: null })
        render(<BooksPage />)
        await screen.findByRole('heading', { level: 1, name: 'Books (1)' })
        vi.mocked(listBooks).mockResolvedValue({ books: [TDD, DDD], error: null })

        const form = screen.getByRole('form', { name: 'Book details' })
        await userEvent.type(screen.getAllByRole('textbox', { name: 'ISBN' })[1], '9780321146533')
        await userEvent.type(form.querySelector('input[name="title"]') as HTMLElement, 'Test-Driven Development')
        await userEvent.click(screen.getByRole('button', { name: 'Add the book' }))

        expect(await screen.findByRole('heading', { level: 1, name: 'Books (2)' })).toBeInTheDocument()
    })

    it('should remove a deleted book from the list', async () => {
        render(<BooksPage />)
        await screen.findByRole('heading', { level: 1, name: 'Books (1)' })

        await userEvent.click(screen.getByRole('button', { name: 'Delete the book “Domain-Driven Design”' }))
        await userEvent.click(screen.getByRole('button', { name: 'Delete the book “Domain-Driven Design” for good' }))

        expect(deleteBook).toHaveBeenCalledExactlyOnceWith(1)
        await waitFor(() =>
            expect(screen.queryByRole('heading', { level: 2, name: 'Domain-Driven Design' })).not.toBeInTheDocument()
        )
        expect(screen.getByText('No books yet')).toBeInTheDocument()
    })
})
