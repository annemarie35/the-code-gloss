import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import PageLayout from '@/src/pages/pageLayout'

describe('Layout', () => {
    beforeEach(() => {
        render(
            <PageLayout title="À propos">
                <div>Dummy</div>
            </PageLayout>
        )
    })

    it('should contain a custom title', () => {
        expect(screen.getByRole('heading', { level: 2, name: 'À propos' })).toBeDefined()
    })

    it('should keep the name of the site as text', () => {
        for (const word of ['The', 'Code', 'Gloss']) expect(screen.getByText(word, { exact: true })).toBeInTheDocument()
    })

    it('should show the fairy as a decorative image, with its size reserved, loaded at once', () => {
        const fairy = document.querySelector('img[src="/images/code-gloss-fairy.svg"]')

        expect(fairy).toHaveAttribute('alt', '')
        expect(fairy).toHaveAttribute('width', '140')
        expect(fairy).toHaveAttribute('height', '120')
        expect(fairy).toHaveAttribute('loading', 'eager')
        expect(screen.queryByRole('img')).not.toBeInTheDocument()
    })
})
