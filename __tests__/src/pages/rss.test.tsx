import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import RssPage from '@/src/pages/rss'
import { listGloses } from '@/src/client/api/gloses-api'
import { glosesDto } from '@/__tests__/test-helpers'
import type { PropsWithChildren } from 'react'

vi.mock('next/head', () => ({ default: ({ children }: PropsWithChildren) => <>{children}</> }))

vi.mock('@/src/client/api/gloses-api', () => ({ listGloses: vi.fn() }))

describe('RSS page', () => {
    beforeEach(() => {
        vi.mocked(listGloses).mockResolvedValue({ gloses: glosesDto, error: null })
    })

    it('should render the RSS page heading', async () => {
        render(<RssPage />)

        await waitFor(() => expect(document.title).toBe('Flux RSS · The Code Gloss'))
    })

    it('should display a link to subscribe to the RSS feed', async () => {
        render(<RssPage />)

        expect(await screen.findByRole('link', { name: "S'abonner au flux RSS" })).toHaveAttribute('href', '/api/rss')
    })

    it('should display the gloses with their date once loaded', async () => {
        render(<RssPage />)
        expect(screen.getByText('Chargement...')).toBeInTheDocument()

        expect(await screen.findByRole('heading', { name: 'Hexagonale architecture' })).toBeInTheDocument()
        expect(screen.getByText('Invented by Alistair Cockburn in 2005')).toBeInTheDocument()
        expect(screen.getByText('02/01/2025')).toBeInTheDocument()
        expect(screen.queryByText('Chargement...')).not.toBeInTheDocument()
    })

    it('should display a glose without a date', async () => {
        vi.mocked(listGloses).mockResolvedValue({ gloses: [{ ...glosesDto[0], createdAt: '' }], error: null })

        render(<RssPage />)

        expect(await screen.findByRole('heading', { name: 'Hexagonale architecture' })).toBeInTheDocument()
        expect(screen.queryByText('Invalid Date')).not.toBeInTheDocument()
    })
})
