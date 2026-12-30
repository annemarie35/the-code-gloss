import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import React from 'react'
import About from '@/src/pages/about'
import type { PropsWithChildren } from 'react'

vi.mock('next/head', () => ({ default: ({ children }: PropsWithChildren) => <>{children}</> }))

describe('About', () => {
    beforeEach(() => {
        render(<About />)
    })
    it('should render About page', () => {
        expect(document.title).toBe('À propos · The Code Gloss')
    })

    it('should contain 7 paragraphs', async () => {
        expect(screen.getAllByTestId('paragraph').length).toBe(7)
    })

    it('should link to the documentation of the API', () => {
        expect(screen.getByRole('link', { name: "Documentation de l'API" })).toHaveAttribute(
            'href',
            '/api-documentation'
        )
    })

    it('should not render any empty paragraph', () => {
        screen.getAllByTestId('paragraph').forEach((paragraph) => {
            expect(paragraph.textContent?.trim()).not.toBe('')
        })
    })
})
