import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BookForm from '@/src/components/book-form'
import { toBookDto } from '@/src/adapters/presenters/book-presenter'
import { aBook } from '@/__tests__/fakes/in-memory-book-repository'

const SAVED = toBookDto(aBook({ id: 4 }))
const answer = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) })
}
const titleField = () => screen.getByRole('textbox', { name: 'Title' })
const submit = () => screen.getByRole('button', { name: 'Add the book' })

describe('BookForm', () => {
    beforeEach(() => {
        answer(201, { message: 'Book added', book: SAVED })
    })

    it('should be a form named by its heading, with the submit button enabled while empty', () => {
        render(<BookForm prefill={null} />)

        expect(screen.getByRole('form', { name: 'Book details' })).toHaveAttribute('id', 'add-book')
        expect(submit()).toHaveAttribute('aria-disabled', 'false')
        expect(titleField()).not.toHaveFocus()
    })

    it('should show the prefilled values and give the title field the focus', () => {
        render(<BookForm prefill={{ isbn: '9780321125217', title: 'Domain-Driven Design', authors: 'Eric Evans' }} />)

        expect(screen.getByRole('textbox', { name: 'ISBN' })).toHaveValue('9780321125217')
        expect(titleField()).toHaveValue('Domain-Driven Design')
        expect(screen.getByRole('textbox', { name: 'Authors' })).toHaveValue('Eric Evans')
        expect(titleField()).toHaveFocus()
    })

    it('should send the book and give the saved one', async () => {
        const onSaved = vi.fn()
        render(<BookForm prefill={{ isbn: '9780321125217', title: 'Domain-Driven Design' }} onSaved={onSaved} />)

        await userEvent.click(submit())

        expect(fetch).toHaveBeenCalledWith('/api/books', expect.objectContaining({ method: 'POST' }))
        expect(onSaved).toHaveBeenCalledExactlyOnceWith(SAVED)
    })

    it('should keep the typed values and tell why the book was refused', async () => {
        const error = 'A book with the ISBN 9780321125217 already exists'
        answer(409, { error, code: 'duplicate-isbn' })
        render(<BookForm prefill={null} />)

        await userEvent.type(screen.getByRole('textbox', { name: 'ISBN' }), '9780321125217')
        await userEvent.type(titleField(), 'Domain-Driven Design')
        await userEvent.click(submit())

        expect(await screen.findByRole('alert')).toHaveTextContent(error)
        expect(titleField()).toHaveValue('Domain-Driven Design')
    })
})
