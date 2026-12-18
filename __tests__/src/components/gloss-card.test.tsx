import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GlossCard, { GlossCardGlose } from '@/src/components/gloss-card'

const glose: GlossCardGlose = {
    id: 1,
    title: 'Test Card 1',
    description: 'Description du test card 1',
    createdAt: new Date('2023-05-10').toString(),
    tags: [
        { id: 1, name: 'Test', color: 'bg-blue-500' },
        { id: 2, name: 'React', color: 'bg-green-500' }
    ],
    themes: [],
    introductionYear: null
}

describe('GlossCard', () => {
    it('devrait afficher le titre et la description de la glose', () => {
        render(<GlossCard glose={glose} />)

        expect(screen.getByRole('heading', { name: 'Test Card 1' })).toBeInTheDocument()
        expect(screen.getByText('Description du test card 1')).toBeInTheDocument()
    })

    it('devrait formater la date de création', () => {
        render(<GlossCard glose={glose} />)

        expect(screen.getByText(/10 mai 2023/)).toBeInTheDocument()
    })

    it('devrait afficher une glose sans date, sans la ligne de date', () => {
        render(<GlossCard glose={{ ...glose, createdAt: '' }} />)

        expect(screen.getByText('Test Card 1')).toBeInTheDocument()
        expect(screen.queryByText('Créé le:')).not.toBeInTheDocument()
    })

    it("devrait afficher l'année d'introduction du concept, comme une date lisible par les machines", () => {
        render(<GlossCard glose={{ ...glose, introductionYear: 1974 }} />)

        expect(screen.getByRole('term')).toHaveTextContent('Introduit en')
        expect(screen.getByRole('definition')).toHaveTextContent('1974')
        const year = screen.getByText('1974')
        expect(year.tagName).toBe('TIME')
        expect(year).toHaveAttribute('datetime', '1974')
    })

    it("devrait afficher une glose sans année d'introduction, sans la ligne d'année", () => {
        render(<GlossCard glose={glose} />)

        expect(screen.queryByText('Introduit en')).not.toBeInTheDocument()
        expect(screen.queryByRole('term')).not.toBeInTheDocument()
    })

    it('devrait afficher chaque tag avec sa couleur', () => {
        render(<GlossCard glose={glose} />)

        expect(screen.getByText('Test')).toHaveClass('bg-blue-500')
        expect(screen.getByText('React')).toHaveClass('bg-green-500')
    })

    it('devrait proposer de générer une fiche de révision de la glose avec Claude', async () => {
        render(<GlossCard glose={glose} />)
        const button = screen.getByRole('button', { name: 'Fiche de révision' })

        expect(button).toHaveAccessibleDescription('Générer une fiche de révision avec Claude')
        await userEvent.click(button)
        expect(screen.getByRole('dialog')).toHaveAccessibleName('Fiche de révision : Test Card 1')
    })

    it('devrait afficher chaque thème comme une pastille non cliquable', () => {
        render(<GlossCard glose={{ ...glose, themes: ['DDD', 'CRAFT'] }} />)

        expect(screen.getByText('DDD')).toHaveClass('rounded-full')
        expect(screen.getByText('CRAFT')).toHaveClass('rounded-full')
        expect(screen.queryByRole('button', { name: 'DDD' })).not.toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'CRAFT' })).not.toBeInTheDocument()
    })
})
