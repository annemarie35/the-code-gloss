import { expect, it, describe, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import React from 'react'

import { createMockFetchResponse, glosesDto } from '@/__tests__/test-helpers'
import Page from '@/src/pages/index'
import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'

vi.mock('next/head', () => ({ default: ({ children }: React.PropsWithChildren) => <>{children}</> }))

const glosesWithThemes: GloseDto[] = [
    { ...glosesDto[0], id: 1, title: 'Hexagonale architecture', themes: ['CRAFT'] },
    { ...glosesDto[0], id: 2, title: 'Bounded context', themes: ['DDD'] }
]

function mockFetchGloses(data: GloseDto[]) {
    const fetchResponse = createMockFetchResponse({ data, ok: true, status: 200 })
    global.fetch = vi.fn().mockResolvedValue(createMockFetchResponse(fetchResponse))
}

describe('Page', () => {
    describe('Render properly', () => {
        beforeEach(() => {
            mockFetchGloses(glosesDto)
            render(<Page />)
        })

        it('should contain a title', () => {
            expect(document.title).toBe('✨ Make your code knowledge shine ✨ · The Code Gloss')
        })

        it('should contain a form', async () => {
            expect(screen.getAllByTestId('gloss-terms-form')).toBeDefined()
        })

        it('should show the question box right under the menu, before the form to add a gloss', () => {
            const question = screen.getByRole('textbox', { name: 'Your question' })
            const addForm = screen.getByTestId('gloss-terms-form')

            expect(question.compareDocumentPosition(addForm) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
            expect(screen.getByRole('button', { name: 'Ask' })).toBeInTheDocument()
        })

        it('should contain a glose', async () => {
            expect(await screen.findByText('Hexagonale architecture')).toBeInTheDocument()
            expect(screen.getByText('02 janvier 2025', { exact: false })).toBeInTheDocument()
        })

        it('should display a loading message until gloses are loaded', async () => {
            expect(screen.getByText(/Chargement des données en cours/i)).toBeInTheDocument()

            await waitFor(() => expect(screen.queryByText(/Chargement des données en cours/i)).not.toBeInTheDocument())
        })

        it('should not display an error message when gloses are loaded', async () => {
            await screen.findByText('Hexagonale architecture')

            expect(screen.queryByText(/Une erreur est survenue/)).not.toBeInTheDocument()
        })
    })

    describe('Render with errors retrieving gloses', () => {
        beforeEach(() => {
            vi.spyOn(console, 'error').mockImplementation(() => {})
        })

        afterEach(() => {
            vi.restoreAllMocks()
        })

        it('should display an error message', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network down'))
            render(<Page />)

            expect(
                await screen.findByText('Une erreur est survenue en récupérant la liste des gloses')
            ).toBeInTheDocument()
            expect(screen.queryByText(/Chargement des données en cours/i)).not.toBeInTheDocument()
        })

        it('should tell the visitor to retry later past the limit of reads', async () => {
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

    describe('Filter by theme', () => {
        beforeEach(async () => {
            mockFetchGloses(glosesWithThemes)
            render(<Page />)
            await screen.findByText('Bounded context')
        })

        it('should only display gloses of the selected theme', async () => {
            await userEvent.click(screen.getByRole('button', { name: 'DDD' }))

            expect(screen.getByText('Bounded context')).toBeInTheDocument()
            expect(screen.queryByText('Hexagonale architecture')).not.toBeInTheDocument()
            expect(screen.getByRole('button', { name: 'DDD' })).toHaveAttribute('aria-pressed', 'true')
        })

        it('should display all gloses again when the theme is unselected', async () => {
            await userEvent.click(screen.getByRole('button', { name: 'DDD' }))
            await userEvent.click(screen.getByRole('button', { name: 'DDD' }))

            expect(screen.getByText('Bounded context')).toBeInTheDocument()
            expect(screen.getByText('Hexagonale architecture')).toBeInTheDocument()
            expect(screen.getByRole('button', { name: 'DDD' })).toHaveAttribute('aria-pressed', 'false')
        })

        it('should keep both themes selected when two are toggled', async () => {
            await userEvent.click(screen.getByRole('button', { name: 'DDD' }))
            await userEvent.click(screen.getByRole('button', { name: 'CRAFT' }))

            expect(screen.getByText('Bounded context')).toBeInTheDocument()
            expect(screen.getByText('Hexagonale architecture')).toBeInTheDocument()
            expect(screen.getByRole('button', { name: 'DDD' })).toHaveAttribute('aria-pressed', 'true')
            expect(screen.getByRole('button', { name: 'CRAFT' })).toHaveAttribute('aria-pressed', 'true')
        })

        it('should keep the other selected themes when one theme is unselected', async () => {
            await userEvent.click(screen.getByRole('button', { name: 'DDD' }))
            await userEvent.click(screen.getByRole('button', { name: 'CRAFT' }))
            await userEvent.click(screen.getByRole('button', { name: 'DDD' }))

            expect(screen.getByText('Hexagonale architecture')).toBeInTheDocument()
            expect(screen.queryByText('Bounded context')).not.toBeInTheDocument()
            expect(screen.getByRole('button', { name: 'CRAFT' })).toHaveAttribute('aria-pressed', 'true')
            expect(screen.getByRole('button', { name: 'DDD' })).toHaveAttribute('aria-pressed', 'false')
        })

        it('should say that no glose has the selected themes, not that there is no glose, and drop it once unselected', async () => {
            await userEvent.click(screen.getByRole('button', { name: 'OPS' }))

            expect(screen.getByText('Aucune glose pour ces thèmes')).toBeInTheDocument()
            expect(screen.queryByText('Aucune glose pour le moment')).not.toBeInTheDocument()

            await userEvent.click(screen.getByRole('button', { name: 'OPS' }))

            expect(screen.queryByText('Aucune glose pour ces thèmes')).not.toBeInTheDocument()
            expect(screen.getByText('Bounded context')).toBeInTheDocument()
        })
    })

    describe('Without any glose', () => {
        it('should tell that there is no glose yet', async () => {
            mockFetchGloses([])
            render(<Page />)

            expect(await screen.findByText('Aucune glose pour le moment')).toBeInTheDocument()
            expect(screen.queryByText('Aucune glose pour ces thèmes')).not.toBeInTheDocument()
        })

        it('should still tell that there is no glose yet once a theme is selected, since the filter hides nothing', async () => {
            mockFetchGloses([])
            render(<Page />)
            await screen.findByText('Aucune glose pour le moment')

            await userEvent.click(screen.getByRole('button', { name: 'OPS' }))

            expect(screen.getByText('Aucune glose pour le moment')).toBeInTheDocument()
            expect(screen.queryByText('Aucune glose pour ces thèmes')).not.toBeInTheDocument()
        })
    })

    describe('Reached from the Add a gloss button', () => {
        const scrollIntoView = vi.fn()

        beforeEach(() => {
            scrollIntoView.mockClear()
            Element.prototype.scrollIntoView = scrollIntoView
        })

        afterEach(() => {
            window.history.replaceState(null, '', '/')
        })

        it('should bring the form back into view once the gloses above it are loaded', async () => {
            window.history.replaceState(null, '', '/#add-gloss')
            mockFetchGloses(glosesDto)
            render(<Page />)

            await screen.findByText(glosesDto[0].title)

            await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1))
            expect(scrollIntoView.mock.contexts[0]).toBe(screen.getByTestId('gloss-terms-form'))
        })

        it('should leave the scroll alone without the anchor of the form', async () => {
            mockFetchGloses(glosesDto)
            render(<Page />)

            await screen.findByText(glosesDto[0].title)

            expect(scrollIntoView).not.toHaveBeenCalled()
        })
    })
})
