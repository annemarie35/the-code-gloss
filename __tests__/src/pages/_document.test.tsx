import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import Document from '@/src/pages/_document'

const { Main, NextScript } = vi.hoisted(() => ({ Main: vi.fn(() => null), NextScript: vi.fn(() => null) }))

vi.mock('next/document', () => ({
    Html: ({ children, lang }: { children: ReactNode; lang: string }) => <div data-lang={lang}>{children}</div>,
    Head: ({ children }: { children: ReactNode }) => <div data-testid="head">{children}</div>,
    Main,
    NextScript
}))

const iconLinks = () =>
    [...document.querySelectorAll('link')].map((link) => ({
        rel: link.getAttribute('rel'),
        href: link.getAttribute('href'),
        type: link.getAttribute('type'),
        sizes: link.getAttribute('sizes')
    }))

describe('Document', () => {
    it('should give every page the favicon in ICO and SVG, and the icon of the iOS home screen', () => {
        render(<Document />)

        expect(iconLinks()).toEqual([
            { rel: 'icon', href: '/favicon.ico', type: null, sizes: '32x32' },
            { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml', sizes: null },
            { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', type: null, sizes: null }
        ])
    })

    it('should keep the language of the pages and render them with the scripts of Next', () => {
        const { container } = render(<Document />)

        expect(container.querySelector('[data-lang]')).toHaveAttribute('data-lang', 'en')
        expect(Main).toHaveBeenCalled()
        expect(NextScript).toHaveBeenCalled()
    })
})
