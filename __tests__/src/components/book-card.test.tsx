import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BookCard from '@/src/components/book-card'
import { toBookDto } from '@/src/adapters/presenters/book-presenter'
import { aBook } from '@/__tests__/fakes/in-memory-book-repository'

const BOOK = toBookDto(aBook({ id: 4 }))

describe('BookCard', () => {
    it('should show the book in an article named by its level 2 heading', () => {
        render(<BookCard book={BOOK} lazy={false} />)

        expect(screen.getByRole('article')).toBeInTheDocument()
        expect(screen.getByRole('heading', { level: 2, name: 'Domain-Driven Design' })).toBeInTheDocument()
        expect(screen.getByText('Tackling Complexity in the Heart of Software')).toBeInTheDocument()
        expect(screen.getByText('Eric Evans · Addison-Wesley · 2003')).toBeInTheDocument()
        expect(screen.getByText('ISBN 9780321125217 · 529 pages')).toBeInTheDocument()
        expect(screen.getByText('The blue book.')).toBeInTheDocument()
        expect(screen.getByRole('list', { name: 'Themes' })).toHaveTextContent('DDD')
    })

    it('should date the book in English, and its update only once updated', () => {
        const { rerender } = render(<BookCard book={BOOK} lazy={false} />)
        expect(screen.getByText(/Added on/)).toHaveTextContent('Added on 30 December 2026')
        expect(screen.queryByText(/updated on/)).not.toBeInTheDocument()

        rerender(<BookCard book={{ ...BOOK, updatedAt: '2026-12-31T10:00:00.000Z' }} lazy={false} />)
        expect(screen.getByText(/Added on/)).toHaveTextContent('Added on 30 December 2026, updated on 31 December 2026')
    })

    it('should show a decorative placeholder without a cover', () => {
        render(<BookCard book={BOOK} lazy={false} />)

        expect(screen.getByTestId('cover-placeholder')).toHaveAttribute('aria-hidden', 'true')
        expect(screen.queryByRole('img')).not.toBeInTheDocument()
    })

    it('should show the cover served by the site as a decorative image, lazy when asked', () => {
        const withCover = toBookDto(aBook({ id: 4, hasCover: true }))
        const { container } = render(<BookCard book={withCover} lazy={true} />)
        const image = container.querySelector('img')

        expect(image).toHaveAttribute('src', withCover.coverUrl)
        expect(image).toHaveAttribute('alt', '')
        expect(image).toHaveAttribute('loading', 'lazy')
        expect(image).toHaveAttribute('width', '400')
        expect(image).toHaveAttribute('height', '600')
    })

    it('should offer to edit and delete the book, named after it', async () => {
        const onEdit = vi.fn()
        render(<BookCard book={BOOK} lazy={false} onEdit={onEdit} onDelete={vi.fn()} />)

        await userEvent.click(screen.getByRole('button', { name: 'Edit the book “Domain-Driven Design”' }))

        expect(onEdit).toHaveBeenCalledExactlyOnceWith(BOOK)
        expect(screen.getByRole('button', { name: 'Delete the book “Domain-Driven Design”' })).toHaveTextContent(
            'Delete'
        )
    })

    it('should offer no action without handlers', () => {
        render(<BookCard book={BOOK} lazy={false} />)

        expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })
})
