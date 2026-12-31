import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FoodList, { shownCount } from '@/src/components/food-list'
import { toFoodItemDto } from '@/src/adapters/presenters/food-presenter'
import { aFoodItem } from '@/__tests__/fakes/in-memory-food-repository'

const ARTICLE = toFoodItemDto(
    aFoodItem({ id: 1, title: 'Out of the Tar Pit', mediaType: 'ARTICLE', themes: ['DESIGN'], hasThumbnail: true })
)
const VIDEO = toFoodItemDto(aFoodItem({ id: 2, title: 'Is TDD dead?', mediaType: 'VIDEO', themes: ['TEST'] }))
const PODCAST = toFoodItemDto(
    aFoodItem({ id: 3, title: 'Software Engineering Radio', mediaType: 'PODCAST', themes: [] })
)

const grid = () => screen.getAllByRole('list').find((list) => list.tagName === 'UL' && list.classList.contains('grid'))

describe('FoodList', () => {
    it('should tell while the links load, then show them', () => {
        const { rerender } = render(<FoodList loading food={[]} error="" />)
        expect(screen.getByText('Chargement des données en cours')).toBeInTheDocument()

        rerender(<FoodList loading={false} food={[ARTICLE, VIDEO]} error="" />)

        expect(screen.getByRole('heading', { level: 1, name: 'Food (2)' })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'Add a link' })).toHaveAttribute('href', '/food#add-food')
    })

    it('should give the error of the API, without the list', () => {
        render(<FoodList loading={false} food={[]} error="Trop de lectures des liens" />)

        expect(screen.getByText('Trop de lectures des liens')).toBeInTheDocument()
        expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
    })

    it('should say when there is no link yet, and keep the media type and theme filters, as the other pages do', () => {
        render(<FoodList loading={false} food={[]} error="" />)

        expect(screen.getByText('Aucun lien pour le moment')).toBeInTheDocument()
        expect(screen.getByRole('group', { name: 'Type de média' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'DESIGN' })).toHaveAttribute('aria-pressed', 'false')
    })

    it('should keep saying there is no link yet when a theme is chosen on an empty list', async () => {
        render(<FoodList loading={false} food={[]} error="" />)

        await userEvent.click(screen.getByRole('button', { name: 'DESIGN' }))

        expect(screen.getByRole('button', { name: 'DESIGN' })).toHaveAttribute('aria-pressed', 'true')
        expect(screen.getByText('Aucun lien pour le moment')).toBeInTheDocument()
    })

    it('should list the cards in a list kept as one by Safari, the first three thumbnails loaded first', () => {
        const items = [1, 2, 3, 4].map((id) =>
            toFoodItemDto(aFoodItem({ id, title: `Lien ${id}`, hasThumbnail: true }))
        )
        const { container } = render(<FoodList loading={false} food={items} error="" />)

        expect(grid()).toHaveAttribute('role', 'list')
        expect(grid()?.children).toHaveLength(4)
        expect([...container.querySelectorAll('img')].map((image) => image.getAttribute('loading'))).toEqual([
            'eager',
            'eager',
            'eager',
            'lazy'
        ])
    })

    it('should filter by media type and announce how many links are shown', async () => {
        render(<FoodList loading={false} food={[ARTICLE, VIDEO, PODCAST]} error="" />)
        expect(screen.getByRole('status')).toHaveTextContent('')

        await userEvent.click(screen.getByRole('radio', { name: 'Vidéo' }))

        expect(
            within(grid()!)
                .getAllByRole('heading', { level: 2 })
                .map(({ textContent }) => textContent)
        ).toEqual(['Is TDD dead?'])
        expect(screen.getByRole('heading', { level: 1, name: 'Food (1)' })).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent('1 lien affiché')
    })

    it('should filter by theme too, and say when no link matches', async () => {
        render(<FoodList loading={false} food={[ARTICLE, VIDEO, PODCAST]} error="" />)

        await userEvent.click(screen.getByRole('button', { name: 'DESIGN' }))
        expect(
            within(grid()!)
                .getAllByRole('heading', { level: 2 })
                .map(({ textContent }) => textContent)
        ).toEqual(['Out of the Tar Pit'])
        await userEvent.click(screen.getByRole('radio', { name: 'Podcast' }))

        expect(screen.getByText('Aucun lien pour ces filtres')).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent('Aucun lien affiché')
    })

    it('should offer neither editing nor deleting without the handlers', () => {
        render(<FoodList loading={false} food={[ARTICLE]} error="" />)

        expect(screen.queryByRole('button', { name: /Modifier|Supprimer/ })).not.toBeInTheDocument()
    })

    it('should edit a link in the dialog, then announce the change', async () => {
        const revised = { ...VIDEO, title: 'TDD is dead. Long live testing.' }
        global.fetch = vi.fn().mockResolvedValue({
            ok: true,
            status: 200,
            json: () => Promise.resolve({ food: revised })
        })
        const onSaved = vi.fn()
        render(<FoodList loading={false} food={[ARTICLE, VIDEO]} error="" onSaved={onSaved} onDelete={vi.fn()} />)

        await userEvent.click(screen.getByRole('button', { name: 'Modifier le lien « Is TDD dead? »' }))
        expect(screen.getByRole('dialog', { name: 'Modifier le lien' })).toBeInTheDocument()
        expect(screen.getByRole('textbox', { name: 'Titre' })).toHaveValue('Is TDD dead?')
        await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

        await vi.waitFor(() => expect(onSaved).toHaveBeenCalledExactlyOnceWith(revised))
        await vi.waitFor(() =>
            expect(screen.queryByRole('dialog', { name: 'Modifier le lien' })).not.toBeInTheDocument()
        )
        expect(screen.getByRole('status')).toHaveTextContent(
            'Lien « TDD is dead. Long live testing. » modifié avec succès'
        )
    })

    it('should focus the title of the list once a link is deleted', async () => {
        const onDelete = vi.fn().mockResolvedValue(null)
        render(<FoodList loading={false} food={[ARTICLE, VIDEO]} error="" onDelete={onDelete} />)

        await userEvent.click(screen.getByRole('button', { name: 'Supprimer le lien « Is TDD dead? »' }))
        await userEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement le lien « Is TDD dead? »' }))

        expect(onDelete).toHaveBeenCalledExactlyOnceWith(2)
        await vi.waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus())
    })

    it.each([
        [0, 'Aucun lien affiché'],
        [1, '1 lien affiché'],
        [3, '3 liens affichés']
    ])('should count %i links as %s', (count, text) => {
        expect(shownCount(count)).toBe(text)
    })
})
