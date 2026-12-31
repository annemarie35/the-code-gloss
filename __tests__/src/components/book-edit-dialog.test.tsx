import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BookEditDialog from '@/src/components/book-edit-dialog'
import { toBookDto } from '@/src/adapters/presenters/book-presenter'
import { aBook } from '@/__tests__/fakes/in-memory-book-repository'

const BOOK = toBookDto(aBook({ id: 4 }))
const WITH_COVER = toBookDto(aBook({ id: 4, hasCover: true }))
const REVISED = { ...BOOK, title: 'Domain-Driven Design Reference' }

const answer = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) })
}
const dialog = () => screen.getByRole('dialog', { hidden: true }) as HTMLDialogElement
const titleField = () => screen.getByRole('textbox', { name: 'Title' })

describe('BookEditDialog', () => {
    beforeEach(() => {
        answer(200, { message: 'Book updated', book: REVISED })
    })

    it('should stay closed without a book', () => {
        render(<BookEditDialog book={null} onClose={vi.fn()} onSaved={vi.fn()} />)

        expect(dialog().open).toBe(false)
    })

    it('should open as a modal named by its level 1 heading, the title field focused and filled', () => {
        render(<BookEditDialog book={BOOK} onClose={vi.fn()} onSaved={vi.fn()} />)

        expect(dialog().open).toBe(true)
        expect(screen.getByRole('dialog', { name: 'Edit the book' })).toBeInTheDocument()
        expect(screen.getByRole('form', { name: 'Edit the book' })).toBeInTheDocument()
        expect(titleField()).toHaveFocus()
        expect(titleField()).toHaveValue('Domain-Driven Design')
        expect(screen.getByRole('textbox', { name: 'Cover address' })).toHaveValue('')
        expect(screen.queryByRole('checkbox', { name: 'Remove the cover' })).not.toBeInTheDocument()
    })

    it('should explain how to keep the cover, and offer to remove it', () => {
        render(<BookEditDialog book={WITH_COVER} onClose={vi.fn()} onSaved={vi.fn()} />)

        expect(screen.getByRole('textbox', { name: 'Cover address' })).toHaveAccessibleDescription(
            'Optional: leave empty to keep the current cover, or the address of a new PNG, JPEG, WebP or GIF image of 1 MiB at most'
        )
        expect(screen.getByRole('checkbox', { name: 'Remove the cover' })).not.toBeChecked()
    })

    it('should save the book at its address and give the updated one', async () => {
        const onSaved = vi.fn()
        render(<BookEditDialog book={BOOK} onClose={vi.fn()} onSaved={onSaved} />)

        await userEvent.clear(titleField())
        await userEvent.type(titleField(), 'Domain-Driven Design Reference')
        await userEvent.click(screen.getByRole('button', { name: 'Save' }))

        expect(fetch).toHaveBeenCalledWith('/api/books/4', expect.objectContaining({ method: 'PUT' }))
        expect(onSaved).toHaveBeenCalledExactlyOnceWith(REVISED)
    })

    it('should tell why the update was refused and keep the typed values', async () => {
        const error = 'A book with the ISBN 9780321146533 already exists'
        answer(409, { error, code: 'duplicate-isbn' })
        render(<BookEditDialog book={BOOK} onClose={vi.fn()} onSaved={vi.fn()} />)

        await userEvent.clear(titleField())
        await userEvent.type(titleField(), 'Another title')
        await userEvent.click(screen.getByRole('button', { name: 'Save' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(error)
        expect(titleField()).toHaveValue('Another title')
    })

    it('should close without saving on Cancel', async () => {
        const onClose = vi.fn()
        render(<BookEditDialog book={BOOK} onClose={onClose} onSaved={vi.fn()} />)

        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

        expect(dialog().open).toBe(false)
        expect(onClose).toHaveBeenCalled()
        expect(fetch).not.toHaveBeenCalled()
    })
})
