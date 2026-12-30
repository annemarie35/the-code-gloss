import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import Header from '@/src/components/header'

describe('Header', () => {
    beforeEach(() => {
        render(<Header />)
    })

    it('should be the banner landmark of the page', () => {
        expect(screen.getByRole('banner')).toBeInTheDocument()
    })

    it('should lead the brand to the home page, named after the site', () => {
        const brand = screen.getByRole('link', { name: 'The Code Gloss, home' })

        expect(brand).toHaveAttribute('href', '/')
        expect(brand).toHaveTextContent('The Code Gloss')
    })

    it('should write the brand in large text, as its pink needs it to stay readable', () => {
        expect(screen.getByRole('link', { name: 'The Code Gloss, home' })).toHaveClass('text-2xl')
    })

    it('should show the fairy as a decorative image, with its size reserved, loaded at once', () => {
        const fairy = document.querySelector('img[src="/images/code-gloss-fairy.svg"]')

        expect(fairy).toHaveAttribute('alt', '')
        expect(fairy).toHaveAttribute('width', '62')
        expect(fairy).toHaveAttribute('height', '53')
        expect(fairy).toHaveAttribute('loading', 'eager')
    })

    it('should leave the fairy out on the narrowest screens, so that the menu button fits by the brand', () => {
        expect(document.querySelector('img[src="/images/code-gloss-fairy.svg"]')).toHaveClass('max-[359px]:hidden')
    })

    it('should hold the navbar', () => {
        expect(within(screen.getByRole('banner')).getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    })

    it('should stay at the top of the page while it scrolls', () => {
        expect(screen.getByRole('banner')).toHaveClass('sticky', 'top-3')
    })
})
