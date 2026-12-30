import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import Navbar from '@/src/components/navbar'

describe('Navbar', () => {
    beforeEach(() => {
        render(<Navbar />)
    })

    it('should be the main navigation landmark of the page', () => {
        expect(screen.getByRole('navigation', { name: 'Main' })).toBe(screen.getByTestId('navbar'))
    })

    it('should list its links, one per item, in their order', () => {
        const items = within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('listitem')

        expect(items.map((item) => within(item).getByRole('link').getAttribute('href'))).toEqual([
            '/about',
            '/',
            '/people',
            '/quotes',
            '/tags',
            '/feeds',
            '/frise',
            '/rss'
        ])
    })

    it('should have a link to about page', async () => {
        expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about')
    })

    it('should have a link to home page', async () => {
        expect(screen.getByRole('link', { name: 'Gloses' })).toHaveAttribute('href', '/')
    })

    it('should have a link to people page', async () => {
        expect(screen.getByRole('link', { name: 'People' })).toHaveAttribute('href', '/people')
    })

    it('should have a link to quotes page, right after the people one', async () => {
        const names = screen.getAllByRole('link').map((link) => link.textContent)

        expect(screen.getByRole('link', { name: 'Quotes' })).toHaveAttribute('href', '/quotes')
        expect(names.indexOf('Quotes')).toBe(names.indexOf('People') + 1)
    })

    it('should have a link to tags page, right after the quotes one', async () => {
        const names = screen.getAllByRole('link').map((link) => link.textContent)

        expect(screen.getByRole('link', { name: 'Tags' })).toHaveAttribute('href', '/tags')
        expect(names.indexOf('Tags')).toBe(names.indexOf('Quotes') + 1)
    })

    it('should have a link to feeds page', async () => {
        expect(screen.getByRole('link', { name: 'Feeds' })).toHaveAttribute('href', '/feeds')
    })

    it('should have a link to timeline page', async () => {
        expect(screen.getByRole('link', { name: 'Timeline' })).toHaveAttribute('href', '/frise')
    })

    it('should put the timeline link between the feeds link and the rss link', async () => {
        const names = screen.getAllByRole('link').map((link) => link.getAttribute('aria-label') ?? link.textContent)

        expect(names.slice(-3)).toEqual(['Feeds', 'Timeline', 'RSS'])
    })

    it('should have a link to rss page', async () => {
        expect(screen.getByRole('link', { name: 'RSS' })).toHaveAttribute('href', '/rss')
    })
})
