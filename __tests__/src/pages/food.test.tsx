import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FoodPage from '@/src/pages/food'
import { addFood, deleteFood, listFood, updateFood } from '@/src/client/api/food-api'
import { toFoodItemDto } from '@/src/adapters/presenters/food-presenter'
import { aFoodItem } from '@/__tests__/fakes/in-memory-food-repository'
import type { PropsWithChildren } from 'react'

vi.mock('next/head', () => ({ default: ({ children }: PropsWithChildren) => <>{children}</> }))
vi.mock('@/src/client/api/food-api', () => ({
    listFood: vi.fn(),
    addFood: vi.fn(),
    updateFood: vi.fn(),
    deleteFood: vi.fn()
}))

const precedes = (first: HTMLElement, second: HTMLElement) =>
    Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

const TDD = toFoodItemDto(aFoodItem({ id: 1, title: 'Is TDD dead?' }))
const TAR_PIT = toFoodItemDto(aFoodItem({ id: 2, title: 'Out of the Tar Pit', mediaType: 'ARTICLE' }))

type FoodRead = Awaited<ReturnType<typeof listFood>>

const pendingRead = () => {
    let answer: (read: FoodRead) => void = () => {}
    vi.mocked(listFood).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    return (food: FoodRead['food']) => act(async () => answer({ food, error: null }))
}

const cardTitles = () =>
    screen.queryAllByRole('article').map((article) => within(article).getByRole('heading', { level: 2 }).textContent)

describe('Food page', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.mocked(listFood).mockResolvedValue({ food: [TDD, TAR_PIT], error: null })
        vi.mocked(addFood).mockResolvedValue({ food: TAR_PIT, error: null })
        vi.mocked(deleteFood).mockResolvedValue({ error: null })
    })

    it('should name the page Food', () => {
        render(<FoodPage />)

        expect(document.title).toBe('Food · The Code Gloss')
    })

    it('should open on the question box, then the links, then the form to add one', async () => {
        render(<FoodPage />)

        const title = await screen.findByRole('heading', { level: 1, name: 'Food (2)' })
        const question = screen.getByRole('textbox', { name: /question/i })
        const form = screen.getByRole('form', { name: 'Add a link' })
        expect(precedes(question, title)).toBe(true)
        expect(precedes(title, form)).toBe(true)
    })

    it('should display a loading message while reading the links, then the links', async () => {
        const answer = pendingRead()
        render(<FoodPage />)
        expect(screen.getByText('Chargement des données en cours')).toBeInTheDocument()

        await answer([TDD, TAR_PIT])

        expect(cardTitles()).toEqual(['Is TDD dead?', 'Out of the Tar Pit'])
    })

    it('should read the links again once one is added', async () => {
        render(<FoodPage />)
        await screen.findByRole('heading', { level: 1, name: 'Food (2)' })
        vi.mocked(listFood).mockResolvedValue({
            food: [TDD, TAR_PIT, { ...TAR_PIT, id: 3, title: 'Simple Made Easy' }],
            error: null
        })

        await userEvent.type(screen.getByRole('textbox', { name: 'Titre' }), 'Simple Made Easy')
        await userEvent.type(
            screen.getByRole('textbox', { name: 'Lien' }),
            'https://www.infoq.com/presentations/Simple-Made-Easy/'
        )
        await userEvent.click(screen.getByRole('button', { name: 'Ajouter le lien' }))

        expect(await screen.findByRole('heading', { level: 1, name: 'Food (3)' })).toBeInTheDocument()
    })

    it('should replace a link once it is edited', async () => {
        const revised = { ...TDD, title: 'TDD is dead. Long live testing.' }
        vi.mocked(updateFood).mockResolvedValue({ food: revised, error: null })
        render(<FoodPage />)

        await userEvent.click(await screen.findByRole('button', { name: 'Modifier le lien « Is TDD dead? »' }))
        await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

        await waitFor(() => expect(cardTitles()).toEqual(['TDD is dead. Long live testing.', 'Out of the Tar Pit']))
        expect(updateFood).toHaveBeenCalledExactlyOnceWith(1, expect.objectContaining({ title: 'Is TDD dead?' }))
    })

    it('should remove a deleted link, even when an older read comes back after', async () => {
        const answer = pendingRead()
        vi.mocked(listFood).mockResolvedValueOnce({ food: [TDD, TAR_PIT], error: null })
        render(<FoodPage />)
        await answer([TDD, TAR_PIT])

        await userEvent.click(screen.getByRole('button', { name: 'Supprimer le lien « Is TDD dead? »' }))
        await userEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement le lien « Is TDD dead? »' }))

        await waitFor(() => expect(cardTitles()).toEqual(['Out of the Tar Pit']))
        expect(deleteFood).toHaveBeenCalledExactlyOnceWith(1)
    })

    it('should keep a link whose deletion is refused, and tell why', async () => {
        vi.mocked(deleteFood).mockResolvedValue({ error: 'Le site est en lecture seule pour le moment' })
        render(<FoodPage />)

        await userEvent.click(await screen.findByRole('button', { name: 'Supprimer le lien « Is TDD dead? »' }))
        await userEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement le lien « Is TDD dead? »' }))

        expect(await screen.findByRole('alert')).toHaveTextContent('Le site est en lecture seule pour le moment')
        expect(cardTitles()).toEqual(['Is TDD dead?', 'Out of the Tar Pit'])
    })

    it('should tell when the links cannot be read', async () => {
        vi.mocked(listFood).mockResolvedValue({
            food: [],
            error: 'Trop de lectures des liens, réessaie dans une minute'
        })
        render(<FoodPage />)

        expect(await screen.findByText('Trop de lectures des liens, réessaie dans une minute')).toBeInTheDocument()
    })
})
