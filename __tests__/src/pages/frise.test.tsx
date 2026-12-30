import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMockFetchResponse, glosesDto } from '@/__tests__/test-helpers'
import Page from '@/src/pages/frise'
import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'
import type { PropsWithChildren } from 'react'

vi.mock('next/head', () => ({ default: ({ children }: PropsWithChildren) => <>{children}</> }))

const precedes = (first: HTMLElement, second: HTMLElement) =>
    Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

const gloses: GloseDto[] = [
    { ...glosesDto[0], id: 1, title: 'Domain-Driven Design (DDD)', introductionYear: 2003, themes: ['DDD'] },
    { ...glosesDto[0], id: 2, title: "Conway's law", introductionYear: 1968, themes: ['ARCHITECTURE'] },
    { ...glosesDto[0], id: 3, title: 'YAGNI', introductionYear: null, themes: ['CRAFT'] },
    { ...glosesDto[0], id: 4, title: 'Event sourcing', introductionYear: null, themes: ['ARCHITECTURE', 'DDD'] }
]

const datedTitles = () =>
    within(screen.getByRole('region', { name: /Frise des gloses/ }))
        .getAllByRole('listitem')
        .map((item) => item.textContent)

const undatedTitles = () =>
    within(screen.getByRole('region', { name: /Date inconnue/ }))
        .getAllByRole('listitem')
        .map((item) => item.textContent)

function mockFetchGloses(data: GloseDto[]) {
    const fetchResponse = createMockFetchResponse({ data, ok: true, status: 200 })
    global.fetch = vi.fn().mockResolvedValue(createMockFetchResponse(fetchResponse))
}

describe('Page Frise', () => {
    describe('quand les gloses sont lues', () => {
        beforeEach(() => {
            mockFetchGloses(gloses)
            render(<Page />)
        })

        it('devrait avoir pour titre la frise chronologique', () => {
            expect(document.title).toBe('Frise chronologique · The Code Gloss')
        })

        it('devrait ouvrir sur la boîte à questions, avant la frise', async () => {
            const question = screen.getByRole('textbox', { name: 'Your question' })

            expect(precedes(question, screen.getByText('Chargement des données en cours'))).toBe(true)
            expect(screen.getByRole('button', { name: 'Ask' })).toBeInTheDocument()
            await waitFor(() => expect(screen.queryByText('Chargement des données en cours')).not.toBeInTheDocument())
        })

        it('devrait dire que les gloses se chargent, jusqu’à ce qu’elles soient lues', async () => {
            expect(screen.getByText('Chargement des données en cours')).toBeInTheDocument()
            expect(screen.queryByRole('heading', { level: 1, name: 'Timeline' })).not.toBeInTheDocument()

            await waitFor(() => expect(screen.queryByText('Chargement des données en cours')).not.toBeInTheDocument())
        })

        it('devrait ranger les gloses lues sur la frise, par année', async () => {
            const frise = await screen.findByRole('region', { name: 'Frise des gloses, de 1968 à 2003' })

            expect(
                within(frise)
                    .getAllByRole('listitem')
                    .map((item) => item.textContent)
            ).toEqual(["1968 Conway's law", '2003 Domain-Driven Design (DDD)'])
        })

        it('devrait lister à part les gloses sans année', async () => {
            const section = await screen.findByRole('region', { name: /Date inconnue/ })

            expect(within(section).getByText('YAGNI')).toBeInTheDocument()
        })
    })

    describe('filtre par thème', () => {
        beforeEach(async () => {
            mockFetchGloses(gloses)
            render(<Page />)
            await screen.findByRole('region', { name: /Frise des gloses/ })
        })

        it('devrait proposer un bouton par thème, aucun sélectionné', () => {
            expect(screen.getByRole('button', { name: 'DDD' })).toHaveAttribute('aria-pressed', 'false')
            expect(screen.getByRole('button', { name: 'ARCHITECTURE' })).toHaveAttribute('aria-pressed', 'false')
        })

        it('devrait ne garder que les gloses du thème choisi, sur la frise et parmi les gloses sans année', async () => {
            await userEvent.click(screen.getByRole('button', { name: 'DDD' }))

            expect(screen.getByRole('button', { name: 'DDD' })).toHaveAttribute('aria-pressed', 'true')
            expect(datedTitles()).toEqual(['2003 Domain-Driven Design (DDD)'])
            expect(undatedTitles()).toEqual(['Event sourcing'])
        })

        it('devrait garder les gloses de l’un ou l’autre des thèmes choisis', async () => {
            await userEvent.click(screen.getByRole('button', { name: 'DDD' }))
            await userEvent.click(screen.getByRole('button', { name: 'CRAFT' }))

            expect(datedTitles()).toEqual(['2003 Domain-Driven Design (DDD)'])
            expect(undatedTitles()).toEqual(['Event sourcing', 'YAGNI'])
        })

        it('devrait recalculer les bornes de la frise sur les gloses gardées', async () => {
            await userEvent.click(screen.getByRole('button', { name: 'DDD' }))

            expect(screen.getByRole('region', { name: 'Frise des gloses de 2003' })).toBeInTheDocument()
        })

        it('devrait tout remontrer quand le thème est désélectionné', async () => {
            await userEvent.click(screen.getByRole('button', { name: 'DDD' }))
            await userEvent.click(screen.getByRole('button', { name: 'DDD' }))

            expect(datedTitles()).toEqual(["1968 Conway's law", '2003 Domain-Driven Design (DDD)'])
        })

        it('devrait dire qu’aucune glose datée ne correspond, quand le thème n’en garde aucune', async () => {
            await userEvent.click(screen.getByRole('button', { name: 'CRAFT' }))

            expect(screen.getByText('Aucune glose datée à placer sur la frise.')).toBeInTheDocument()
            expect(undatedTitles()).toEqual(['YAGNI'])
        })

        it('devrait dire qu’aucune glose n’a les thèmes choisis, et le retirer une fois le thème désélectionné', async () => {
            await userEvent.click(screen.getByRole('button', { name: 'OPS' }))

            expect(screen.getByText('Aucune glose pour ces thèmes')).toBeInTheDocument()
            expect(screen.queryByText('Aucune glose pour le moment')).not.toBeInTheDocument()

            await userEvent.click(screen.getByRole('button', { name: 'OPS' }))

            expect(screen.queryByText('Aucune glose pour ces thèmes')).not.toBeInTheDocument()
            expect(datedTitles()).toEqual(["1968 Conway's law", '2003 Domain-Driven Design (DDD)'])
        })
    })

    describe('quand il n’y a aucune glose', () => {
        it('devrait dire qu’il n’y a encore aucune glose', async () => {
            mockFetchGloses([])
            render(<Page />)

            expect(await screen.findByText('Aucune glose pour le moment')).toBeInTheDocument()
            expect(screen.queryByText('Aucune glose pour ces thèmes')).not.toBeInTheDocument()
        })

        it('devrait toujours dire qu’il n’y a encore aucune glose une fois un thème choisi, le filtre ne cachant rien', async () => {
            mockFetchGloses([])
            render(<Page />)
            await screen.findByText('Aucune glose pour le moment')

            await userEvent.click(screen.getByRole('button', { name: 'OPS' }))

            expect(screen.getByText('Aucune glose pour le moment')).toBeInTheDocument()
            expect(screen.queryByText('Aucune glose pour ces thèmes')).not.toBeInTheDocument()
        })
    })

    describe('quand les gloses ne peuvent pas être lues', () => {
        beforeEach(() => {
            vi.spyOn(console, 'error').mockImplementation(() => {})
        })

        afterEach(() => {
            vi.restoreAllMocks()
        })

        it('devrait afficher le message d’erreur, sans frise', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network down'))
            render(<Page />)

            expect(
                await screen.findByText('Une erreur est survenue en récupérant la liste des gloses')
            ).toBeInTheDocument()
            expect(screen.queryByRole('region', { name: /Frise des gloses/ })).not.toBeInTheDocument()
            expect(screen.queryByText('Chargement des données en cours')).not.toBeInTheDocument()
            expect(screen.queryByRole('heading', { level: 1, name: 'Timeline' })).not.toBeInTheDocument()
        })

        it('devrait dire de réessayer plus tard, au-delà de la limite de lectures', async () => {
            const error = 'Trop de lectures des gloses, réessaie dans une minute'
            global.fetch = vi.fn().mockResolvedValue({
                ok: false,
                status: 429,
                json: () => Promise.resolve({ error, code: 'too-many-reads' })
            })
            render(<Page />)

            expect(await screen.findByText(error)).toBeInTheDocument()
        })
    })
})
