import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import QuotesForm from '@/src/components/quotes-form'
import { toQuoteDto } from '@/src/adapters/presenters/quote-presenter'
import { aQuote } from '@/__tests__/fakes/in-memory-quote-repository'
import { THEMES, themeLabel } from '@/src/core/domain/theme/Theme'

const textField = () => screen.getByRole('textbox', { name: 'Text' })
const authorField = () => screen.getByRole('textbox', { name: 'Author' })
const sourceField = () => screen.getByRole('textbox', { name: 'Source' })
const yearField = () => screen.getByRole('textbox', { name: 'Year' })
const tagsField = () => screen.getByRole('textbox', { name: 'Tags' })
const themesGroup = () => screen.getByRole('group', { name: 'Themes' })
const themeBox = (label: string) => screen.getByRole('checkbox', { name: label })
const submitButton = () => screen.getByRole('button', { name: 'Add' })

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
        expect(screen.getByText(/^Fields marked/)).toHaveTextContent('Fields marked * are required')
    })

    it('should give the form the id that the Add a quote button leads to', () => {
        render(<QuotesForm />)

        expect(screen.getByTestId('quotes-form')).toHaveAttribute('id', 'add-quote')
    })

    it('should require the text and the author, and leave the source and the year optional', () => {
        render(<QuotesForm />)

        expect(textField()).toBeRequired()
        expect(authorField()).toBeRequired()
        expect(sourceField()).not.toBeRequired()
        expect(yearField()).not.toBeRequired()
        expect(tagsField()).not.toBeRequired()
    })

    it('should ask for the tags as one text, and describe it', () => {
        render(<QuotesForm />)

        expect(tagsField()).toHaveAttribute('type', 'text')
        expect(tagsField()).toHaveAccessibleDescription('Optional, separated by commas')
    })

    it('should offer every theme as an unchecked box, in a group named Themes', () => {
        render(<QuotesForm />)

        const boxes = within(themesGroup()).getAllByRole('checkbox')
        expect(boxes.map((box) => box.getAttribute('value'))).toEqual([...THEMES])
        for (const theme of THEMES) {
            expect(themeBox(themeLabel(theme))).not.toBeChecked()
            expect(themeBox(themeLabel(theme))).toHaveAttribute('name', 'quote-themes')
        }
    })

    it('should write the text in a multiline field', () => {
        render(<QuotesForm />)

        expect(textField().tagName).toBe('TEXTAREA')
    })

    it.each([
        [textField, 2000],
        [authorField, 200],
        [sourceField, 500],
        [tagsField, 200]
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
        expect(yearField()).toHaveAccessibleDescription('Optional, for example 1978')
    })

    describe('submit button', () => {
        it('should be disabled while the form is empty', () => {
            render(<QuotesForm />)

            expect(submitButton()).toBeDisabled()
        })

        it('should be disabled when only the text is filled', async () => {
            render(<QuotesForm />)

            await userEvent.type(textField(), 'Talk is cheap. Show me the code.')

            expect(submitButton()).toBeDisabled()
        })

        it('should be disabled when only the author is filled', async () => {
            render(<QuotesForm />)

            await userEvent.type(authorField(), 'Linus Torvalds')

            expect(submitButton()).toBeDisabled()
        })

        it('should be disabled when the text is made of spaces', async () => {
            render(<QuotesForm />)

            await userEvent.type(textField(), '   ')
            await userEvent.type(authorField(), 'Linus Torvalds')

            expect(submitButton()).toBeDisabled()
        })

        it('should be enabled once the text and the author are filled', async () => {
            render(<QuotesForm />)

            await fillRequired()

            expect(submitButton()).toBeEnabled()
        })

        it('should be disabled again when a required field is emptied', async () => {
            render(<QuotesForm />)
            await fillRequired()

            await userEvent.clear(authorField())

            expect(submitButton()).toBeDisabled()
        })
    })

    describe('on submit', () => {
        it('should post the tags and the checked themes', async () => {
            render(<QuotesForm />)
            await fillRequired()
            await userEvent.type(tagsField(), 'Linux, Code')
            await userEvent.click(themeBox('CRAFT'))
            await userEvent.click(themeBox('SOFTWARE ENGINEERING'))

            await userEvent.click(submitButton())

            await screen.findByText('Citation de Linus Torvalds ajoutée avec succès')
            const body = JSON.parse(vi.mocked(fetch).mock.calls[0][1]?.body as string)
            expect(body).toMatchObject({ tags: 'Linux, Code', themes: ['CRAFT', 'SOFTWARE_ENGINEERING'] })
        })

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
            await userEvent.type(tagsField(), 'Linux')
            await userEvent.click(themeBox('CRAFT'))

            await userEvent.click(submitButton())

            await screen.findByText('Citation de Linus Torvalds ajoutée avec succès')
            for (const field of [textField(), authorField(), sourceField(), yearField(), tagsField()]) {
                expect(field).toHaveValue('')
            }
            expect(themeBox('CRAFT')).not.toBeChecked()
            expect(submitButton()).toBeDisabled()
        })

        it('should tell in an alert why a quote is refused, and keep every field', async () => {
            const error = "L'année ne peut pas être dans le futur"
            answer(400, { error, code: 'invalid-quote' })
            const onSuccess = vi.fn()
            render(<QuotesForm onSuccess={onSuccess} />)
            await fillRequired()
            await userEvent.type(sourceField(), 'LKML')
            await userEvent.type(yearField(), '2999')
            await userEvent.type(tagsField(), 'Linux')
            await userEvent.click(themeBox('CRAFT'))
            await userEvent.click(themeBox('TEST'))

            await userEvent.click(submitButton())

            expect(await screen.findByRole('alert')).toHaveTextContent(error)
            expect(onSuccess).not.toHaveBeenCalled()
            expect(textField()).toHaveValue('Talk is cheap. Show me the code.')
            expect(authorField()).toHaveValue('Linus Torvalds')
            expect(sourceField()).toHaveValue('LKML')
            expect(yearField()).toHaveValue('2999')
            expect(tagsField()).toHaveValue('Linux')
            expect(themeBox('CRAFT')).toBeChecked()
            expect(themeBox('TEST')).toBeChecked()
            expect(themeBox('DDD')).not.toBeChecked()
            expect(submitButton()).toBeEnabled()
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
