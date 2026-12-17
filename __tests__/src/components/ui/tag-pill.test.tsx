import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TagPill } from '@/src/components/ui/tag-pill'

describe('TagPill', () => {
    it('devrait afficher le nom du tag dans un span non interactif', () => {
        render(<TagPill name="React" color="bg-green-500" />)

        const pill = screen.getByText('React')
        expect(pill.tagName).toBe('SPAN')
        expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('devrait appliquer la couleur du tag en plus du style de pastille', () => {
        render(<TagPill name="React" color="bg-green-500" />)

        expect(screen.getByText('React')).toHaveClass('bg-green-500 text-white text-xs px-2 py-1 rounded-full', {
            exact: true
        })
    })
})
