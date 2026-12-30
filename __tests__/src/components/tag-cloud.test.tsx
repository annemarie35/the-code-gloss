import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import TagCloud, { usageDescription } from '@/src/components/tag-cloud'
import { CloudLabel } from '@/src/core/domain/tag/TagCloud'

const DESIGN: CloudLabel = { kind: 'tag', label: 'Design', total: 40, gloses: 30, people: 6, quotes: 4 }
const CRAFT: CloudLabel = { kind: 'theme', label: 'CRAFT', total: 10, gloses: 8, people: 0, quotes: 2 }
const YAGNI: CloudLabel = { kind: 'tag', label: 'YAGNI', total: 1, gloses: 1, people: 0, quotes: 0 }

const renderCloud = (props: Partial<Parameters<typeof TagCloud>[0]> = {}) =>
    render(<TagCloud title="Tags & Thèmes" loading={false} error="" labels={[CRAFT, DESIGN, YAGNI]} {...props} />)

const itemOf = (label: string) => screen.getByText(label).closest('li') as HTMLElement

describe('usageDescription', () => {
    it('should give the total and the uses of each kind of item', () => {
        expect(usageDescription(DESIGN)).toBe('40 utilisations, 30 gloses, 6 personnes, 4 citations')
    })

    it('should leave out the kinds of item that do not use the label', () => {
        expect(usageDescription({ ...DESIGN, total: 4, gloses: 0, people: 0, quotes: 4 })).toBe(
            '4 utilisations, 4 citations'
        )
    })

    it('should write a single use in the singular', () => {
        expect(usageDescription({ ...DESIGN, total: 3, gloses: 1, people: 1, quotes: 1 })).toBe(
            '3 utilisations, 1 glose, 1 personne, 1 citation'
        )
        expect(usageDescription(YAGNI)).toBe('1 utilisation, 1 glose')
    })

    it('should tell that a theme is a theme', () => {
        expect(usageDescription(CRAFT)).toBe('thème, 10 utilisations, 8 gloses, 2 citations')
    })
})

describe('TagCloud', () => {
    describe('while the labels are read', () => {
        it('should tell they are loading, with no title nor list yet', () => {
            renderCloud({ loading: true, labels: [] })

            expect(screen.getByText('Chargement des données en cours')).toBeInTheDocument()
            expect(screen.queryByRole('heading')).not.toBeInTheDocument()
            expect(screen.queryByRole('list')).not.toBeInTheDocument()
        })
    })

    describe('when the labels cannot be read', () => {
        it('should display the error, with no title over a cloud that could not be read', () => {
            renderCloud({ labels: [], error: 'Une erreur est survenue en récupérant les tags et les thèmes' })

            expect(screen.getByText('Une erreur est survenue en récupérant les tags et les thèmes')).toBeInTheDocument()
            expect(screen.queryByRole('heading')).not.toBeInTheDocument()
        })
    })

    describe('title', () => {
        it('should count the labels shown in the title it is given', () => {
            renderCloud()

            expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Tags & Thèmes \(3\)$/)
        })

        it('should not count an empty cloud', () => {
            renderCloud({ title: 'Thèmes', labels: [] })

            expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Thèmes$/)
        })
    })

    describe('when there is no label', () => {
        it('should say there is no tag yet', () => {
            renderCloud({ labels: [] })

            expect(screen.getByText('Aucun tag pour le moment')).toBeInTheDocument()
            expect(screen.queryByRole('list')).not.toBeInTheDocument()
        })

        it('should say the message it is given', () => {
            renderCloud({ labels: [], emptyMessage: 'Aucun thème pour le moment' })

            expect(screen.getByText('Aucun thème pour le moment')).toBeInTheDocument()
        })
    })

    describe('cloud', () => {
        it('should list every label in its order, keeping the list semantics of a flex list', () => {
            renderCloud()

            const list = screen.getByRole('list')
            expect(list).toHaveAttribute('role', 'list')
            expect(
                within(list)
                    .getAllByRole('listitem')
                    .map((item) => item.firstElementChild?.textContent)
            ).toEqual(['CRAFT', 'Design', 'YAGNI'])
        })

        it('should give the screen readers the number of uses of each label, not only its size', () => {
            renderCloud()

            expect(itemOf('Design')).toHaveTextContent('Design : 40 utilisations, 30 gloses, 6 personnes, 4 citations')
            expect(itemOf('CRAFT')).toHaveTextContent('CRAFT : thème, 10 utilisations, 8 gloses, 2 citations')
        })

        it('should hide the number of uses from the screen only', () => {
            renderCloud()

            expect(within(itemOf('Design')).getByText(/40 utilisations/)).toHaveClass('sr-only')
        })

        it('should write the most used label the largest and a label used once the smallest', () => {
            renderCloud()

            expect(screen.getByText('Design')).toHaveClass('text-4xl')
            expect(screen.getByText('YAGNI')).toHaveClass('text-sm')
        })

        it('should show a theme as a pill, to tell it from the tags', () => {
            renderCloud()

            expect(screen.getByText('CRAFT')).toHaveClass('rounded-full', 'border', 'bg-white')
            expect(screen.getByText('Design')).not.toHaveClass('rounded-full')
        })
    })
})
