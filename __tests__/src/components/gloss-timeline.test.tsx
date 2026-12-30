import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GlossTimeline, { TimelineGlose } from '@/src/components/gloss-timeline'

const gloses: TimelineGlose[] = [
    { id: 1, title: 'Domain-Driven Design (DDD)', introductionYear: 2003 },
    { id: 2, title: "Conway's law", introductionYear: 1968 },
    { id: 3, title: 'YAGNI', introductionYear: null },
    { id: 4, title: 'Anti-corruption layer (ACL)', introductionYear: 2003 },
    { id: 5, title: 'KISS', introductionYear: null }
]

describe('GlossTimeline', () => {
    it('devrait titrer la frise « Timeline »', () => {
        render(<GlossTimeline gloses={gloses} />)

        expect(screen.getByRole('heading', { level: 1, name: 'Timeline' })).toBeInTheDocument()
    })

    it('devrait garder le titre au-dessus du message, quand il n’y a aucune glose', () => {
        render(<GlossTimeline gloses={[]} />)

        expect(screen.getByRole('heading', { level: 1, name: 'Timeline' })).toBeInTheDocument()
        expect(screen.getByText('Aucune glose pour le moment')).toBeInTheDocument()
    })

    it('devrait nommer la frise avec l’année de la plus ancienne glose et celle de la plus récente', () => {
        render(<GlossTimeline gloses={gloses} />)

        expect(screen.getByRole('region', { name: 'Frise des gloses, de 1968 à 2003' })).toBeInTheDocument()
    })

    it('devrait nommer la frise avec sa seule année quand toutes ses gloses la partagent', () => {
        render(<GlossTimeline gloses={gloses.filter(({ introductionYear }) => introductionYear === 2003)} />)

        expect(screen.getByRole('region', { name: 'Frise des gloses de 2003' })).toBeInTheDocument()
    })

    it('devrait lister les gloses datées dans l’ordre des années, puis des titres', () => {
        render(<GlossTimeline gloses={gloses} />)

        const frise = screen.getByRole('region', { name: /Frise des gloses/ })
        const items = within(within(frise).getByRole('list')).getAllByRole('listitem')
        expect(items.map((item) => item.textContent)).toEqual([
            "1968 Conway's law",
            '2003 Anti-corruption layer (ACL)',
            '2003 Domain-Driven Design (DDD)'
        ])
    })

    it('devrait donner chaque année comme une date lisible par les machines', () => {
        render(<GlossTimeline gloses={gloses} />)

        expect(screen.getByText('1968').closest('time')).toHaveAttribute('dateTime', '1968')
    })

    describe('focus au clavier', () => {
        const givenWidths = ({ content, visible }: { content: number; visible: number }) => {
            vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(content)
            vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(visible)
        }

        afterEach(() => {
            vi.restoreAllMocks()
        })

        it('devrait pouvoir recevoir le focus quand la frise dépasse sa largeur, pour la faire défiler', async () => {
            givenWidths({ content: 3000, visible: 1184 })
            render(<GlossTimeline gloses={gloses} />)

            await userEvent.tab()

            expect(screen.getByRole('region', { name: /Frise des gloses/ })).toHaveFocus()
        })

        it('ne devrait pas être un arrêt du clavier quand la frise tient dans sa largeur', async () => {
            givenWidths({ content: 900, visible: 1184 })
            render(<GlossTimeline gloses={gloses} />)

            await userEvent.tab()

            const frise = screen.getByRole('region', { name: /Frise des gloses/ })
            expect(frise).not.toHaveFocus()
            expect(frise).not.toHaveAttribute('tabindex')
        })
    })

    it('devrait placer chaque glose selon son année, à 40 px par an', () => {
        render(<GlossTimeline gloses={gloses} />)

        expect(screen.getByText("Conway's law").closest('li')).toHaveStyle({ left: '320px' })
        expect(screen.getByText('Anti-corruption layer (ACL)').closest('li')).toHaveStyle({ left: '1720px' })
    })

    it('devrait empiler les lignes d’étiquettes tous les 32 px', () => {
        render(<GlossTimeline gloses={gloses} />)

        expect(screen.getByText('Anti-corruption layer (ACL)').closest('li')).toHaveStyle({ bottom: '80px' })
        expect(screen.getByText('Domain-Driven Design (DDD)').closest('li')).toHaveStyle({ bottom: '112px' })
    })

    it('devrait dessiner les traits dans un calque sous les étiquettes, pour qu’aucun ne passe sur un texte', () => {
        render(<GlossTimeline gloses={gloses} />)

        const list = within(screen.getByRole('region', { name: /Frise des gloses/ })).getByRole('list')
        const stems = list.previousElementSibling

        expect(list.querySelector('[aria-hidden="true"]')).toBeNull()
        expect(stems).toHaveAttribute('aria-hidden', 'true')
        expect(stems?.children).toHaveLength(3)
    })

    it('devrait faire partir chaque trait du bas plat de son étiquette, dans sa marge, et graduer au même décalage', () => {
        render(<GlossTimeline gloses={gloses} />)

        const list = within(screen.getByRole('region', { name: /Frise des gloses/ })).getByRole('list')
        const conwayStem = list.previousElementSibling?.children[0]

        expect(screen.getByText("Conway's law").closest('li')).toHaveStyle({ left: '320px' })
        expect(conwayStem).toHaveStyle({ left: '332px' })
        expect(screen.getByText('1970').parentElement).toHaveStyle({ left: '412px' })
    })

    it('devrait cacher la graduation aux lecteurs d’écran, l’année étant déjà dans chaque glose', () => {
        render(<GlossTimeline gloses={gloses} />)

        expect(screen.getByText('1970').closest('[aria-hidden="true"]')).not.toBeNull()
    })

    it('devrait lister à part les gloses sans année, par titre', () => {
        render(<GlossTimeline gloses={gloses} />)

        const section = screen.getByRole('region', { name: /Date inconnue/ })
        expect(
            within(section)
                .getAllByRole('listitem')
                .map((item) => item.textContent)
        ).toEqual(['KISS', 'YAGNI'])
        expect(within(section).getByRole('heading', { name: 'Date inconnue · 2 gloses' })).toBeInTheDocument()
    })

    it('ne devrait pas afficher la section des gloses sans année quand toutes sont datées', () => {
        render(<GlossTimeline gloses={gloses.filter(({ introductionYear }) => introductionYear !== null)} />)

        expect(screen.queryByRole('heading', { name: /Date inconnue/ })).not.toBeInTheDocument()
    })

    it('devrait dire qu’aucune glose n’est datée, sans frise vide', () => {
        render(<GlossTimeline gloses={[{ id: 3, title: 'YAGNI', introductionYear: null }]} />)

        expect(screen.queryByRole('region', { name: /Frise des gloses/ })).not.toBeInTheDocument()
        expect(screen.getByText('Aucune glose datée à placer sur la frise.')).toBeInTheDocument()
    })

    it('devrait dire qu’il n’y a encore aucune glose, sans frise vide', () => {
        render(<GlossTimeline gloses={[]} />)

        expect(screen.queryByRole('region', { name: /Frise des gloses/ })).not.toBeInTheDocument()
        expect(screen.getByText('Aucune glose pour le moment')).toBeInTheDocument()
        expect(screen.queryByText('Aucune glose datée à placer sur la frise.')).not.toBeInTheDocument()
    })

    it('devrait afficher le message donné à la place de celui par défaut, quand il n’y a aucune glose', () => {
        render(<GlossTimeline gloses={[]} emptyMessage="Aucune glose pour ces thèmes" />)

        expect(screen.getByText('Aucune glose pour ces thèmes')).toBeInTheDocument()
        expect(screen.queryByText('Aucune glose pour le moment')).not.toBeInTheDocument()
    })

    it('ne devrait pas dire qu’il n’y a aucune glose quand des gloses sans année restent', () => {
        render(<GlossTimeline gloses={[{ id: 3, title: 'YAGNI', introductionYear: null }]} />)

        expect(screen.queryByText('Aucune glose pour le moment')).not.toBeInTheDocument()
    })
})
