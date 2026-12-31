import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TagCloudFilter from '@/src/components/tag-cloud-filter'

describe('TagCloudFilter', () => {
    it('should offer the three choices in a group named Afficher', () => {
        render(<TagCloudFilter selected="all" onChange={vi.fn()} />)

        const group = screen.getByRole('group', { name: 'Afficher' })
        expect(group.tagName).toBe('FIELDSET')
        expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual([
            'all',
            'tags',
            'themes'
        ])
    })

    it('should check the selected choice only', () => {
        render(<TagCloudFilter selected="themes" onChange={vi.fn()} />)

        expect(screen.getByRole('radio', { name: 'Themes' })).toBeChecked()
        expect(screen.getByRole('radio', { name: 'Tags and themes' })).not.toBeChecked()
        expect(screen.getByRole('radio', { name: 'Tags' })).not.toBeChecked()
    })

    it('should give the choice that is clicked, by its label', async () => {
        const onChange = vi.fn()
        render(<TagCloudFilter selected="all" onChange={onChange} />)

        await userEvent.click(screen.getByText('Tags'))

        expect(onChange).toHaveBeenCalledExactlyOnceWith('tags')
    })

    it('should give the choice that the arrow keys reach', async () => {
        const onChange = vi.fn()
        render(<TagCloudFilter selected="all" onChange={onChange} />)

        await userEvent.click(screen.getByRole('radio', { name: 'Tags and themes' }))
        await userEvent.keyboard('{ArrowRight}')

        expect(onChange).toHaveBeenLastCalledWith('tags')
    })
})
