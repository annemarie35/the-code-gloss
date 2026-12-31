import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MediaTypeFilter from '@/src/components/media-type-filter'

describe('MediaTypeFilter', () => {
    it('should offer every media type and all of them as radios in a group', () => {
        render(<MediaTypeFilter selected="ALL" onChange={vi.fn()} />)

        const group = screen.getByRole('group', { name: 'Type de média' })
        expect(
            within(group)
                .getAllByRole('radio')
                .map((radio) => radio.getAttribute('value'))
        ).toEqual(['ALL', 'ARTICLE', 'VIDEO', 'PODCAST', 'OTHER'])
        expect(within(group).getByRole('radio', { name: 'Tous' })).toBeChecked()
    })

    it('should check the selected media type', () => {
        render(<MediaTypeFilter selected="PODCAST" onChange={vi.fn()} />)

        expect(screen.getByRole('radio', { name: 'Podcast' })).toBeChecked()
        expect(screen.getByRole('radio', { name: 'Tous' })).not.toBeChecked()
    })

    it('should give the chosen media type', async () => {
        const onChange = vi.fn()
        render(<MediaTypeFilter selected="ALL" onChange={onChange} />)

        await userEvent.click(screen.getByRole('radio', { name: 'Vidéo' }))

        expect(onChange).toHaveBeenCalledExactlyOnceWith('VIDEO')
    })
})
