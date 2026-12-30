import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import PageLayout from '@/src/pages/pageLayout'

vi.mock('next/head', () => ({ default: ({ children }: PropsWithChildren) => <>{children}</> }))

describe('Layout', () => {
    beforeEach(() => {
        render(
            <PageLayout title="À propos">
                <div>Dummy</div>
            </PageLayout>
        )
    })

    it('should give its title to the tab, after the name of the page', () => {
        expect(document.title).toBe('À propos · The Code Gloss')
    })

    it('should not repeat the title as a heading of the page', () => {
        expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
    })

    it('should open on the header of the site, then its content', () => {
        expect(screen.getByRole('banner')).toBeInTheDocument()
        expect(screen.getByText('Dummy')).toBeInTheDocument()
    })

    it('should show the fairy once, in the header', () => {
        expect(document.querySelectorAll('img[src="/images/code-gloss-fairy.svg"]')).toHaveLength(1)
    })
})
