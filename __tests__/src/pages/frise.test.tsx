import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import { createMockFetchResponse, glosesDto } from '@/__tests__/test-helpers'
import Page from '@/src/pages/frise'
import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'

const gloses: GloseDto[] = [
    { ...glosesDto[0], id: 1, title: 'Domain-Driven Design (DDD)', introductionYear: 2003 },
    { ...glosesDto[0], id: 2, title: "Conway's law", introductionYear: 1968 },
    { ...glosesDto[0], id: 3, title: 'YAGNI', introductionYear: null }
]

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
            expect(screen.getByRole('heading', { level: 2, name: 'Frise chronologique' })).toBeInTheDocument()
        })

        it('devrait dire que les gloses se chargent, jusqu’à ce qu’elles soient lues', async () => {
            expect(screen.getByText('Chargement des données en cours')).toBeInTheDocument()

            await waitFor(() => expect(screen.queryByText('Chargement des données en cours')).not.toBeInTheDocument())
        })

        it('devrait ranger les gloses lues sur la frise, par année', async () => {
            const frise = await screen.findByRole('region', { name: 'Frise des gloses, de 1960 à 2010' })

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
