import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import BookFields from '@/src/components/book-fields'

const renderFields = (values = null) =>
    render(
        <form>
            <BookFields idPrefix="test" values={values} coverHelp="Optional cover" />
        </form>
    )

describe('BookFields', () => {
    it('should label every field in English, the required ones marked and required', () => {
        renderFields()

        expect(screen.getByText('Fields marked * are required')).toBeInTheDocument()
        expect(screen.getByRole('textbox', { name: 'ISBN' })).toBeRequired()
        expect(screen.getByRole('textbox', { name: 'Title' })).toBeRequired()
        expect(screen.getByRole('textbox', { name: 'Subtitle' })).not.toBeRequired()
        expect(screen.getByRole('textbox', { name: 'Authors' })).toHaveAccessibleDescription('Separated by commas')
        expect(screen.getByRole('textbox', { name: 'Publisher' })).toBeInTheDocument()
        expect(screen.getByRole('textbox', { name: 'Note' })).toBeInTheDocument()
        expect(screen.getByRole('group', { name: 'Themes' })).toBeInTheDocument()
        expect(screen.getByRole('textbox', { name: 'Cover address' })).toHaveAccessibleDescription('Optional cover')
    })

    it('should take an ISBN as a code, with its format said and checked natively', () => {
        renderFields()
        const isbn = screen.getByRole('textbox', { name: 'ISBN' })

        expect(isbn).toHaveAttribute('type', 'text')
        expect(isbn).not.toHaveAttribute('inputmode')
        expect(isbn).toHaveAttribute('pattern', '[0-9Xx\\- ]{10,17}')
        expect(isbn).toHaveAttribute('autocorrect', 'off')
        expect(isbn).toHaveAttribute('autocapitalize', 'none')
        expect(isbn).toHaveAttribute('spellcheck', 'false')
        expect(isbn).toHaveAccessibleDescription(
            '10 or 13 digits, hyphens and spaces allowed, for example 978-0-321-12521-7'
        )
    })

    it.each(['Year', 'Pages'])('should take the %s as text with a numeric keyboard, never type number', (name) => {
        renderFields()
        const field = screen.getByRole('textbox', { name })

        expect(field).toHaveAttribute('type', 'text')
        expect(field).toHaveAttribute('inputmode', 'numeric')
    })

    it('should show the given values', () => {
        renderFields({
            isbn: '9780321125217',
            title: 'Domain-Driven Design',
            publishedYear: 2003,
            pageCount: 529,
            themes: ['DDD']
        } as never)

        expect(screen.getByRole('textbox', { name: 'ISBN' })).toHaveValue('9780321125217')
        expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('Domain-Driven Design')
        expect(screen.getByRole('textbox', { name: 'Year' })).toHaveValue('2003')
        expect(screen.getByRole('textbox', { name: 'Pages' })).toHaveValue('529')
        expect(screen.getByRole('checkbox', { name: 'DDD' })).toBeChecked()
    })
})
