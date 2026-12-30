import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import Footer from '@/src/components/footer'

describe('Footer', () => {
    beforeEach(() => {
        render(<Footer />)
    })

    it('should be the contentinfo landmark of the page', () => {
        expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    })

    it('should be signed with the year 2026', () => {
        expect(screen.getByText('Made with love @2026')).toBeInTheDocument()
        expect(screen.queryByText(/2024/)).not.toBeInTheDocument()
    })

    it('should lead to the GitHub repository of the site', () => {
        const link = within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Source code on GitHub' })

        expect(link).toHaveAttribute('href', 'https://github.com/annemarie35/the-code-gloss')
    })

    it('should open the repository in the same tab, as every other link of the site', () => {
        expect(screen.getByRole('link', { name: 'Source code on GitHub' })).not.toHaveAttribute('target')
    })

    it('should show where the link has the keyboard focus', () => {
        expect(screen.getByRole('link', { name: 'Source code on GitHub' })).toHaveClass(
            'focus-visible:outline-3',
            'focus-visible:outline-[#6E0B5B]'
        )
    })
})
