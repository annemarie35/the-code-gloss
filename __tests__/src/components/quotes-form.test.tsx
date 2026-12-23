import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import QuotesForm from '@/src/components/quotes-form'
import { toQuoteDto } from '@/src/adapters/presenters/quote-presenter'
import { aQuote } from '@/__tests__/fakes/in-memory-quote-repository'

const textField = () => screen.getByRole('textbox', { name: 'Texte' })
const authorField = () => screen.getByRole('textbox', { name: 'Auteur' })
const sourceField = () => screen.getByRole('textbox', { name: 'Source' })
const yearField = () => screen.getByRole('textbox', { name: 'Année' })
const submitButton = () => screen.getByRole('button', { name: 'Ajouter' })

const answer = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) })
}

const fillRequired = async () => {
    await userEvent.type(textField(), 'Talk is cheap. Show me the code.')
    await userEvent.type(authorField(), 'Linus Torvalds')
}

describe('QuotesForm', () => {
    beforeEach(() => {
        answer(201, { quote: toQuoteDto(aQuote({ author: 'Linus Torvalds' })) })
    })

    it('should display a title, and explain the asterisk once before the fields', () => {
        render(<QuotesForm />)

        expect(screen.getByRole('heading', { name: 'Add a new quote' })).toBeInTheDocument()
        expect(screen.getByText('Les champs marqués * sont obligatoires')).toBeInTheDocument()
    })

    it('should require the text and the author, and leave the source and the year optional', () => {
        render(<QuotesForm />)

        expect(textField()).toBeRequired()
        expect(authorField()).toBeRequired()
        expect(sourceField()).not.toBeRequired()
        expect(yearField()).not.toBeRequired()
    })

    it('should write the text in a multiline field', () => {
        render(<QuotesForm />)

        expect(textField().tagName).toBe('TEXTAREA')
    })

    it.each([
        [textField, 2000],
        [authorField, 200],
        [sourceField, 500]
    ])('should limit the length of a field to that of the domain', (field, max) => {
        render(<QuotesForm />)

        expect(field()).toHaveAttribute('maxlength', String(max))
    })

    it('should ask for the year with a numeric keyboard, up to four digits, and describe it', () => {
        render(<QuotesForm />)

        expect(yearField()).toHaveAttribute('type', 'text')
        expect(yearField()).toHaveAttribute('inputmode', 'numeric')
        expect(yearField()).toHaveAttribute('pattern', '\\d{1,4}')
        expect(yearField()).toHaveAttribute('maxlength', '4')
        expect(yearField()).toHaveAccessibleDescription('Facultatif, par exemple 1978')
    })

    it('should keep the submit button enabled while the form is empty', () => {
        render(<QuotesForm />)

        expect(submitButton()).toBeEnabled()
    })

    describe('on submit', () => {
        it('should post the quote, announce it in a status and call onSuccess', async () => {
            const onSuccess = vi.fn()
            render(<QuotesForm onSuccess={onSuccess} />)
            await fillRequired()

            await userEvent.click(submitButton())

            expect(await screen.findByRole('status')).toHaveTextContent(
                'Citation de Linus Torvalds ajoutée avec succès'
            )
            expect(fetch).toHaveBeenCalledWith('/api/quotes', expect.objectContaining({ method: 'POST' }))
            expect(onSuccess).toHaveBeenCalledOnce()
        })

        it('should keep the button focusable but inactive while the quote is sent, and send it once', async () => {
            let respond: () => void = () => {}
            global.fetch = vi.fn(
                () =>
                    new Promise((resolve) => {
                        respond = () =>
                            resolve({
                                ok: true,
                                status: 201,
                                json: () => Promise.resolve({ quote: toQuoteDto(aQuote({ author: 'Linus Torvalds' })) })
                            })
                    })
            ) as unknown as typeof fetch
            render(<QuotesForm />)
            await fillRequired()

            await userEvent.click(submitButton())
            await userEvent.click(submitButton())

            expect(submitButton()).toHaveAttribute('aria-disabled', 'true')
            expect(submitButton()).toBeEnabled()

            await act(async () => respond())

            await screen.findByText('Citation de Linus Torvalds ajoutée avec succès')
            expect(submitButton()).toHaveAttribute('aria-disabled', 'false')
            expect(fetch).toHaveBeenCalledOnce()
        })

        it('should empty the form after a success', async () => {
            render(<QuotesForm />)
            await fillRequired()
            await userEvent.type(sourceField(), 'LKML')
            await userEvent.type(yearField(), '2000')

            await userEvent.click(submitButton())

            await screen.findByText('Citation de Linus Torvalds ajoutée avec succès')
            for (const field of [textField(), authorField(), sourceField(), yearField()]) {
                expect(field).toHaveValue('')
            }
        })

        it('should tell in an alert why a quote is refused, and keep every field', async () => {
            const error = "L'année ne peut pas être dans le futur"
            answer(400, { error, code: 'invalid-quote' })
            const onSuccess = vi.fn()
            render(<QuotesForm onSuccess={onSuccess} />)
            await fillRequired()
            await userEvent.type(sourceField(), 'LKML')
            await userEvent.type(yearField(), '2999')

            await userEvent.click(submitButton())

            expect(await screen.findByRole('alert')).toHaveTextContent(error)
            expect(onSuccess).not.toHaveBeenCalled()
            expect(textField()).toHaveValue('Talk is cheap. Show me the code.')
            expect(authorField()).toHaveValue('Linus Torvalds')
            expect(sourceField()).toHaveValue('LKML')
            expect(yearField()).toHaveValue('2999')
        })

        it('should clear the error once a quote is added', async () => {
            answer(400, { error: 'Le texte est obligatoire', code: 'invalid-quote' })
            render(<QuotesForm />)
            await fillRequired()
            await userEvent.click(submitButton())
            await screen.findByRole('alert')
            answer(201, { quote: toQuoteDto(aQuote({ author: 'Linus Torvalds' })) })

            await userEvent.click(submitButton())

            await screen.findByText('Citation de Linus Torvalds ajoutée avec succès')
            expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })
    })
})
