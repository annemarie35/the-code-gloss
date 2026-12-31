import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FoodCard, { foodItemName } from '@/src/components/food-card'
import { toFoodItemDto } from '@/src/adapters/presenters/food-presenter'
import { aFoodItem } from '@/__tests__/fakes/in-memory-food-repository'

const ITEM = toFoodItemDto(aFoodItem({ id: 4 }))
const WITH_THUMBNAIL = toFoodItemDto(aFoodItem({ id: 4, hasThumbnail: true }))

describe('FoodCard', () => {
    it('should be an article whose heading links to the content', () => {
        render(<FoodCard item={ITEM} lazy={false} />)

        const article = screen.getByRole('article')
        const link = within(screen.getByRole('heading', { level: 2 })).getByRole('link', { name: 'Is TDD dead?' })
        expect(article).toContainElement(link)
        expect(link).toHaveAttribute('href', 'https://martinfowler.com/articles/is-tdd-dead/')
        expect(link).not.toHaveAttribute('target')
    })

    it('should write the media type in words, then the author', () => {
        render(<FoodCard item={ITEM} lazy={false} />)

        expect(screen.getByText('Video · Martin Fowler, Kent Beck, David Heinemeier Hansson')).toBeInTheDocument()
    })

    it('should leave out the author and the description when there are none', () => {
        render(<FoodCard item={{ ...ITEM, author: null, description: null }} lazy={false} />)

        expect(screen.getByText('Video')).toBeInTheDocument()
        expect(screen.queryByText('Une série de conversations sur la place du TDD.')).not.toBeInTheDocument()
    })

    it('should show the description, the tags and the themes', () => {
        render(<FoodCard item={ITEM} lazy={false} />)

        expect(screen.getByText('Une série de conversations sur la place du TDD.')).toBeInTheDocument()
        expect(within(screen.getByRole('list', { name: 'Tags' })).getAllByRole('listitem')).toHaveLength(2)
        expect(within(screen.getByRole('list', { name: 'Themes' })).getByText('TEST')).toBeInTheDocument()
    })

    it('should give the creation date only, until the link is modified', () => {
        render(<FoodCard item={ITEM} lazy={false} />)

        const dates = screen.getByText(/Ajouté le/)
        expect(dates).toHaveTextContent('Ajouté le 28 décembre 2026')
        expect(dates).not.toHaveTextContent('modifié')
        expect(within(dates).getByText('28 décembre 2026')).toHaveAttribute('datetime', '2026-12-28T10:00:00.000Z')
    })

    it('should give the modification date once it differs from the creation', () => {
        render(<FoodCard item={{ ...ITEM, updatedAt: '2026-12-30T09:00:00.000Z' }} lazy={false} />)

        expect(screen.getByText(/Ajouté le/)).toHaveTextContent(
            'Ajouté le 28 décembre 2026, modifié le 30 décembre 2026'
        )
        expect(screen.getByText('30 décembre 2026')).toHaveAttribute('datetime', '2026-12-30T09:00:00.000Z')
    })

    it('should show the thumbnail as a decorative image of a reserved size, from the site', () => {
        const { container } = render(<FoodCard item={WITH_THUMBNAIL} lazy={false} />)

        const image = container.querySelector('img')
        expect(image).toHaveAttribute('alt', '')
        expect(image).toHaveAttribute('src', WITH_THUMBNAIL.thumbnailUrl)
        expect(image).toHaveAttribute('width', '640')
        expect(image).toHaveAttribute('height', '360')
        expect(image).toHaveAttribute('loading', 'eager')
        expect(image).not.toHaveAttribute('fetchpriority')
        expect(image).toHaveClass('aspect-video', 'object-cover')
        expect(screen.queryByRole('img')).not.toBeInTheDocument()
    })

    it('should load a thumbnail lazily when asked', () => {
        const { container } = render(<FoodCard item={WITH_THUMBNAIL} lazy />)

        expect(container.querySelector('img')).toHaveAttribute('loading', 'lazy')
    })

    it('should show a hidden placeholder of the same ratio when there is no thumbnail', () => {
        const { container } = render(<FoodCard item={ITEM} lazy={false} />)

        expect(container.querySelector('img')).toBeNull()
        const placeholder = screen.getByTestId('thumbnail-placeholder')
        expect(placeholder).toHaveAttribute('aria-hidden', 'true')
        expect(placeholder).toHaveClass('aspect-video')
    })

    it('should have no button without actions', () => {
        render(<FoodCard item={ITEM} lazy={false} />)

        expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('should offer to edit the link, named with its title, the visible text first', async () => {
        const onEdit = vi.fn()
        render(<FoodCard item={ITEM} lazy={false} onEdit={onEdit} />)

        await userEvent.click(screen.getByRole('button', { name: 'Modifier le lien « Is TDD dead? »' }))

        expect(onEdit).toHaveBeenCalledExactlyOnceWith(ITEM)
    })

    it('should offer to delete the link, named with its title', () => {
        render(<FoodCard item={ITEM} lazy={false} onDelete={vi.fn()} />)

        expect(screen.getByRole('button', { name: 'Supprimer le lien « Is TDD dead? »' })).toBeInTheDocument()
    })

    it('should name a link after its title', () => {
        expect(foodItemName({ title: 'Out of the Tar Pit' })).toBe('le lien « Out of the Tar Pit »')
    })
})
