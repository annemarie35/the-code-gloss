import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRouter } from 'next/compat/router'
import Navbar from '@/src/components/navbar'

vi.mock('next/compat/router', () => ({ useRouter: vi.fn() }))

const onPage = (pathname: string | null) => {
    vi.mocked(useRouter).mockReturnValue(pathname === null ? null : ({ pathname } as ReturnType<typeof useRouter>))
    render(<Navbar />)
}

const currentLinks = () =>
    screen
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page')
        .map((link) => link.getAttribute('aria-label') ?? link.textContent)

describe('Navbar current page', () => {
    it('should mark the link of the current page, and that one only', () => {
        onPage('/quotes')

        expect(currentLinks()).toEqual(['Quotes'])
    })

    it('should mark the Gloses link on the home page', () => {
        onPage('/')

        expect(currentLinks()).toEqual(['Gloses'])
    })

    it('should mark the RSS link on the rss page', () => {
        onPage('/rss')

        expect(currentLinks()).toEqual(['RSS feed'])
    })

    it('should mark the API documentation link on the API documentation page', () => {
        onPage('/api-documentation')

        expect(currentLinks()).toEqual(["Documentation de l'API"])
    })

    it('should mark no link on a page out of the menu', () => {
        onPage('/404')

        expect(currentLinks()).toEqual([])
    })

    it('should mark no link when there is no router', () => {
        onPage(null)

        expect(currentLinks()).toEqual([])
    })

    it('should draw the current link as a pill with a border, not by its colour alone', () => {
        onPage('/quotes')

        expect(screen.getByRole('link', { name: 'Quotes' })).toHaveClass(
            'aria-[current=page]:bg-[#FFE9F3]',
            'aria-[current=page]:border-[#A3216B]',
            'rounded-full',
            'border-2'
        )
    })
})

describe('Navbar', () => {
    beforeEach(() => {
        render(<Navbar />)
    })

    it('should be the main navigation landmark of the page', () => {
        expect(screen.getByRole('navigation', { name: 'Main' })).toBe(screen.getByTestId('navbar'))
    })

    it('should list its page links, one per item, in their order', () => {
        const items = within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('listitem')

        expect(items.map((item) => within(item).getByRole('link').getAttribute('href'))).toEqual([
            '/about',
            '/',
            '/people',
            '/quotes',
            '/food',
            '/books',
            '/tags',
            '/feeds',
            '/frise'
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

    it('should have a link to food page, right after the quotes one', async () => {
        const names = screen.getAllByRole('link').map((link) => link.textContent)

        expect(screen.getByRole('link', { name: 'Food' })).toHaveAttribute('href', '/food')
        expect(names.indexOf('Food')).toBe(names.indexOf('Quotes') + 1)
    })

    it('should have a link to books page, right after the food one', async () => {
        const names = screen.getAllByRole('link').map((link) => link.textContent)

        expect(screen.getByRole('link', { name: 'Books' })).toHaveAttribute('href', '/books')
        expect(names.indexOf('Books')).toBe(names.indexOf('Food') + 1)
    })

    it('should have a link to tags page, right after the books one', async () => {
        const names = screen.getAllByRole('link').map((link) => link.textContent)

        expect(screen.getByRole('link', { name: 'Tags' })).toHaveAttribute('href', '/tags')
        expect(names.indexOf('Tags')).toBe(names.indexOf('Books') + 1)
    })

    it('should have a link to feeds page', async () => {
        expect(screen.getByRole('link', { name: 'Feeds' })).toHaveAttribute('href', '/feeds')
    })

    it('should have a link to timeline page', async () => {
        expect(screen.getByRole('link', { name: 'Timeline' })).toHaveAttribute('href', '/frise')
    })

    it('should put the timeline, rss and API documentation links after the feeds link, in that order', async () => {
        const names = screen.getAllByRole('link').map((link) => link.getAttribute('aria-label') ?? link.textContent)

        expect(names.slice(-4)).toEqual(['Feeds', 'Timeline', 'RSS feed', "Documentation de l'API"])
    })

    it('should have a link to rss page', async () => {
        expect(screen.getByRole('link', { name: 'RSS feed' })).toHaveAttribute('href', '/rss')
    })

    it('should have a link to the API documentation page, drawn by an icon hidden from assistive technologies', async () => {
        const link = screen.getByRole('link', { name: "Documentation de l'API" })

        expect(link).toHaveAttribute('href', '/api-documentation')
        expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
        expect(link.querySelector('svg')).toHaveAttribute('stroke', 'currentColor')
    })

    it('should draw the API documentation link as the rss one', async () => {
        expect(screen.getByRole('link', { name: "Documentation de l'API" }).className).toBe(
            screen.getByRole('link', { name: 'RSS feed' }).className
        )
    })

    it('should leave the add button to the gloses, next to which it now stands', () => {
        expect(screen.queryByRole('link', { name: 'Add a gloss' })).not.toBeInTheDocument()
    })

    it('should give every link a target of at least 44 px', () => {
        for (const link of screen.getAllByRole('link')) {
            expect(link.className).toMatch(/\b(min-h-11|min-h-12|size-11)\b/)
        }
    })
})

describe('Navbar menu on narrow screens', () => {
    const menuButton = () => screen.getByRole('button', { name: 'Menu' })
    const menu = () => document.getElementById(menuButton().getAttribute('aria-controls') ?? '') as HTMLElement

    beforeEach(() => {
        render(<Navbar />)
    })

    it('should control the block of the links, closed at first', () => {
        expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
        expect(within(menu()).getByRole('link', { name: 'About' })).toBeInTheDocument()
        expect(menu()).toHaveClass('hidden')
    })

    it('should keep the links shown on wide screens, whatever the button', () => {
        expect(menu()).toHaveClass('min-[1320px]:flex')
        expect(menuButton()).toHaveClass('min-[1320px]:hidden')
    })

    it('should open and close the links', async () => {
        await userEvent.click(menuButton())

        expect(menuButton()).toHaveAttribute('aria-expanded', 'true')
        expect(menu()).not.toHaveClass('hidden')

        await userEvent.click(menuButton())

        expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
        expect(menu()).toHaveClass('hidden')
    })

    it('should close the links once one is followed', async () => {
        await userEvent.click(menuButton())

        await userEvent.click(screen.getByRole('link', { name: 'RSS feed' }))

        expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
    })

    it('should keep the navigation landmark while the links are closed', () => {
        expect(screen.getByRole('navigation', { name: 'Main' })).toContainElement(menu())
    })
})

describe.each(['RSS feed', "Documentation de l'API"])('Navbar tooltip of the %s icon', (label) => {
    const link = () => screen.getByRole('link', { name: label })
    const tooltip = () => within(link()).getByText(label)

    beforeEach(() => {
        render(<Navbar />)
    })

    it('should repeat the name of the link, hidden from assistive technologies', () => {
        expect(tooltip().parentElement).toHaveAttribute('aria-hidden', 'true')
        expect(link()).toHaveAccessibleName(label)
        expect(link()).toHaveAccessibleDescription('')
        expect(link()).not.toHaveAttribute('title')
    })

    it('should be hidden until the link is hovered or focused from the keyboard', () => {
        expect(link()).toHaveClass('group')
        expect(tooltip().parentElement).toHaveClass('hidden', 'group-hover:block', 'group-focus-visible:block')
    })

    it('should be dismissed by Escape while the link is hovered, and come back on the next hover', async () => {
        await userEvent.hover(link())
        await userEvent.keyboard('{Escape}')

        expect(tooltip().parentElement).toHaveClass('hidden')
        expect(tooltip().parentElement).not.toHaveClass('group-hover:block', 'group-focus-visible:block')

        await userEvent.unhover(link())
        await userEvent.hover(link())

        expect(tooltip().parentElement).toHaveClass('group-hover:block', 'group-focus-visible:block')
    })

    it('should be dismissed by Escape while the link has the focus, and come back on the next focus', async () => {
        act(() => link().focus())
        await userEvent.keyboard('{Escape}')

        expect(tooltip().parentElement).not.toHaveClass('group-focus-visible:block')

        act(() => link().blur())
        act(() => link().focus())

        expect(tooltip().parentElement).toHaveClass('group-focus-visible:block')
    })

    it('should come back on the next hover after an Escape, while the link keeps the focus', async () => {
        act(() => link().focus())
        await userEvent.hover(link())
        await userEvent.keyboard('{Escape}')
        await userEvent.unhover(link())

        await userEvent.hover(link())

        expect(link()).toHaveFocus()
        expect(tooltip().parentElement).toHaveClass('group-hover:block', 'group-focus-visible:block')
    })

    it('should come back on the next focus after an Escape, while the link stays hovered', async () => {
        await userEvent.hover(link())
        act(() => link().focus())
        await userEvent.keyboard('{Escape}')
        act(() => link().blur())

        act(() => link().focus())

        expect(tooltip().parentElement).toHaveClass('group-hover:block', 'group-focus-visible:block')
    })

    it('should not be dismissed by an Escape pressed elsewhere', async () => {
        await userEvent.keyboard('{Escape}')
        await userEvent.hover(link())

        expect(tooltip().parentElement).toHaveClass('group-hover:block')
    })
})
