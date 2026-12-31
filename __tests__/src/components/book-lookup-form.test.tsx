import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BookLookupForm from '@/src/components/book-lookup-form'
import { someBookMetadata } from '@/__tests__/fakes/fake-book-metadata-provider'

const answer = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) })
}
const isbnField = () => screen.getByRole('textbox', { name: 'ISBN' })
const lookUp = () => screen.getByRole('button', { name: 'Look up' })

describe('BookLookupForm', () => {
    beforeEach(() => {
        answer(200, { message: 'Found: Domain-Driven Design', book: someBookMetadata() })
    })

    it('should be a form named by its heading, the ISBN field a search with its format said', () => {
        render(<BookLookupForm onFound={vi.fn()} />)

        expect(screen.getByRole('form', { name: 'Find a book by its ISBN' })).toBeInTheDocument()
        expect(isbnField()).toHaveAttribute('enterkeyhint', 'search')
        expect(isbnField()).toHaveAccessibleDescription(
            '10 or 13 digits, hyphens and spaces allowed, for example 978-0-321-12521-7. Open Library fills in the form below.'
        )
        expect(lookUp()).toHaveAttribute('aria-disabled', 'false')
    })

    it('should give the book found and say what to do next', async () => {
        const onFound = vi.fn()
        render(<BookLookupForm onFound={onFound} />)

        await userEvent.type(isbnField(), '0-321-12521-5')
        await userEvent.click(lookUp())

        expect(fetch).toHaveBeenCalledWith('/api/books/isbn/0-321-12521-5', expect.anything())
        expect(onFound).toHaveBeenCalledExactlyOnceWith(someBookMetadata())
        expect(screen.getByRole('status')).toHaveTextContent(
            'Found: Domain-Driven Design. Review the fields below, then add the book.'
        )
    })

    it('should tell why nothing was found, as an alert, and give no book', async () => {
        const error = 'Open Library does not know the ISBN 9780321146533: fill in the book yourself'
        answer(404, { error, code: 'book-metadata-not-found' })
        const onFound = vi.fn()
        render(<BookLookupForm onFound={onFound} />)

        await userEvent.type(isbnField(), '9780321146533')
        await userEvent.click(lookUp())

        expect(await screen.findByRole('alert')).toHaveTextContent(error)
        expect(onFound).not.toHaveBeenCalled()
    })

    it('should not send an ISBN of the wrong format', async () => {
        render(<BookLookupForm onFound={vi.fn()} />)

        await userEvent.type(isbnField(), '123')
        await userEvent.click(lookUp())

        expect(fetch).not.toHaveBeenCalled()
        expect(isbnField()).toHaveAttribute('aria-invalid', 'true')
    })
})
