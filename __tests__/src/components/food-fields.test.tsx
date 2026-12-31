import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import FoodFields from '@/src/components/food-fields'
import { MEDIA_TYPES, mediaTypeLabel } from '@/src/core/domain/food/MediaType'
import { THEMES, themeLabel } from '@/src/core/domain/theme/Theme'

const renderFields = (values: Parameters<typeof FoodFields>[0]['values'] = null) =>
    render(
        <form>
            <FoodFields idPrefix="food" values={values} thumbnailHelp="Optional: a PNG image" />
        </form>
    )

describe('FoodFields', () => {
    it('should require the title and the link, marked by an asterisk explained before the fields', () => {
        renderFields()

        expect(screen.getByText(/^Fields marked/)).toHaveTextContent('Fields marked * are required')
        expect(screen.getByRole('textbox', { name: 'Title' })).toBeRequired()
        expect(screen.getByRole('textbox', { name: 'Link' })).toBeRequired()
        expect(screen.getByRole('textbox', { name: 'Description' })).not.toBeRequired()
        expect(screen.getByRole('textbox', { name: 'Author' })).not.toBeRequired()
    })

    it('should ask for addresses in url fields, described by their help, without text correction', () => {
        renderFields()

        for (const [name, help] of [
            ['Link', 'Full address, for example https://martinfowler.com/articles/is-tdd-dead/'],
            ['Thumbnail address', 'Optional: a PNG image']
        ]) {
            const field = screen.getByRole('textbox', { name })
            expect(field).toHaveAttribute('type', 'url')
            expect(field).toHaveAccessibleDescription(help)
            expect(field).toHaveAttribute('autocorrect', 'off')
            expect(field).toHaveAttribute('autocapitalize', 'none')
            expect(field).toHaveAttribute('spellcheck', 'false')
        }
    })

    it('should link each checked field to an error message, hidden until the field is invalid', () => {
        renderFields()

        for (const [name, error] of [
            ['Title', 'Error: the title is required.'],
            ['Link', 'Error: the link is required and must start with http:// or https://.'],
            ['Thumbnail address', 'Error: the thumbnail address must start with http:// or https://.']
        ]) {
            const field = screen.getByRole('textbox', { name })
            const message = document.getElementById(field.dataset.error ?? '')
            expect(message).toHaveTextContent(error)
            expect(message).toHaveClass('hidden', 'peer-aria-[invalid=true]:block')
            expect(field).toHaveClass('peer')
        }
    })

    it('should offer the media types as radios in a group, the article checked by default', () => {
        renderFields()

        const group = screen.getByRole('group', { name: 'Media type' })
        const radios = within(group).getAllByRole('radio')
        expect(radios.map((radio) => radio.getAttribute('value'))).toEqual([...MEDIA_TYPES])
        MEDIA_TYPES.forEach((mediaType) =>
            expect(within(group).getByRole('radio', { name: mediaTypeLabel(mediaType) })).toBeInTheDocument()
        )
        expect(within(group).getByRole('radio', { name: 'Article' })).toBeChecked()
    })

    it('should offer every theme as an unchecked box in a group', () => {
        renderFields()

        const group = screen.getByRole('group', { name: 'Themes' })
        THEMES.forEach((theme) =>
            expect(within(group).getByRole('checkbox', { name: themeLabel(theme) })).not.toBeChecked()
        )
    })

    it('should fill the fields with the given values', () => {
        renderFields({
            title: 'Is TDD dead?',
            url: 'https://martinfowler.com',
            description: 'Des conversations',
            author: 'Martin Fowler',
            mediaType: 'VIDEO',
            tags: 'TDD',
            themes: ['TEST'],
            thumbnailUrl: 'https://martinfowler.com/a.png'
        })

        expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('Is TDD dead?')
        expect(screen.getByRole('textbox', { name: 'Link' })).toHaveValue('https://martinfowler.com')
        expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Des conversations')
        expect(screen.getByRole('textbox', { name: 'Author' })).toHaveValue('Martin Fowler')
        expect(screen.getByRole('radio', { name: 'Video' })).toBeChecked()
        expect(screen.getByRole('textbox', { name: 'Tags' })).toHaveValue('TDD')
        expect(screen.getByRole('checkbox', { name: 'TEST' })).toBeChecked()
        expect(screen.getByRole('textbox', { name: 'Thumbnail address' })).toHaveValue('https://martinfowler.com/a.png')
    })

    it('should give each field an id of its own prefix', () => {
        render(
            <form>
                <FoodFields idPrefix="add" values={null} thumbnailHelp="a" />
                <FoodFields idPrefix="edit" values={null} thumbnailHelp="b" />
            </form>
        )

        expect(screen.getAllByRole('textbox', { name: 'Title' }).map(({ id }) => id)).toEqual([
            'add-title',
            'edit-title'
        ])
    })
})
