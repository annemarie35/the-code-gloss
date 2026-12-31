import { readFileSync } from 'fs'
import { resolve } from 'path'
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
        expect(fairy).toHaveAttribute('width', '102')
        expect(fairy).toHaveAttribute('height', '87')
        expect(fairy).toHaveAttribute('loading', 'eager')
    })

    it('should reserve the fairy with the ratio of its drawing, so that its height is not changed alone', () => {
        const svg = readFileSync(resolve('public/images/code-gloss-fairy.svg'), 'utf-8')
        const [, , viewBoxWidth, viewBoxHeight] = (svg.match(/viewBox="([^"]+)"/)?.[1] ?? '').split(' ').map(Number)
        const fairy = document.querySelector('img[src="/images/code-gloss-fairy.svg"]')

        expect(Number(fairy?.getAttribute('height'))).toBe(
            Math.round((Number(fairy?.getAttribute('width')) * viewBoxHeight) / viewBoxWidth)
        )
    })

    it('should leave the fairy out on the narrowest screens, so that the menu button fits by the brand', () => {
        expect(document.querySelector('img[src="/images/code-gloss-fairy.svg"]')).toHaveClass('max-[359px]:hidden')
    })

    it('should write the tagline under the name of the site, in the brand', () => {
        const brand = screen.getByRole('link', { name: 'The Code Gloss, home' })

        expect(within(brand).getByText('Make your code knowledge shine', { exact: false })).toBeInTheDocument()
    })

    it('should keep the tagline out of the name of the home link', () => {
        expect(screen.getByRole('link', { name: 'The Code Gloss, home' })).toHaveAccessibleName('The Code Gloss, home')
    })

    it('should hide the sparkles of the tagline from screen readers', () => {
        const tagline = screen.getByText('Make your code knowledge shine', { exact: false })
        const sparkles = [...tagline.querySelectorAll('[aria-hidden="true"]')].map((sparkle) => sparkle.textContent)

        expect(sparkles).toEqual(['✨', '✨'])
        expect(tagline.textContent?.replaceAll('✨', '').trim()).toBe('Make your code knowledge shine')
    })

    it('should write the tagline small, in italics and in the magenta of the brand', () => {
        expect(screen.getByText('Make your code knowledge shine', { exact: false })).toHaveClass(
            'italic',
            'text-[#A3216B]',
            'text-[1rem]'
        )
    })

    it('should leave the tagline out on phones, so that the menu button fits by the brand', () => {
        expect(screen.getByText('Make your code knowledge shine', { exact: false })).toHaveClass('hidden', 'sm:block')
    })

    it('should shrink the fairy on phones, so that the menu button fits by the brand', () => {
        expect(document.querySelector('img[src="/images/code-gloss-fairy.svg"]')).toHaveClass(
            'w-[62px]',
            'sm:w-[102px]',
            'h-auto'
        )
    })

    it('should hold the navbar', () => {
        expect(within(screen.getByRole('banner')).getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    })

    it('should stay at the top of the page while it scrolls', () => {
        expect(screen.getByRole('banner')).toHaveClass('sticky', 'top-3')
    })
})
