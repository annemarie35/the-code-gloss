import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import GlossTermsList from '@/src/components/gloss-terms-list'
import { glosesDto } from '@/__tests__/test-helpers'

describe('Gloss terms List', () => {
    describe('Displays a gloses list', () => {
        beforeEach(() => {
            render(<GlossTermsList loading={false} glosesList={[]} error={''} />)
        })

        it('do not display a waiting message by default', () => {
            expect(screen.queryByText(/Chargement des données en cours/i)).not.toBeInTheDocument()
        })

        it('should tell that there is no glose yet', () => {
            expect(screen.getByText('Aucune glose pour le moment')).toBeInTheDocument()
        })

        it('should keep the title of an empty list, without a count', () => {
            expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Gloses Terms$/)
        })
    })

    describe('When the list is empty for another reason', () => {
        it('should display the message given in place of the default one', () => {
            render(
                <GlossTermsList
                    loading={false}
                    glosesList={[]}
                    error={''}
                    emptyMessage={'Aucune glose pour ces thèmes'}
                />
            )

            expect(screen.getByText('Aucune glose pour ces thèmes')).toBeInTheDocument()
            expect(screen.queryByText('Aucune glose pour le moment')).not.toBeInTheDocument()
        })
    })

    describe('When gloses are not loaded yet', () => {
        beforeEach(() => {
            render(<GlossTermsList loading={true} glosesList={[]} error={''} />)
        })

        it('display a waiting message', () => {
            expect(screen.queryByText(/Chargement des données en cours/i)).toBeInTheDocument()
        })

        it('should not tell that there is no glose yet', () => {
            expect(screen.queryByText('Aucune glose pour le moment')).not.toBeInTheDocument()
        })

        it('should display no title yet', () => {
            expect(screen.queryByRole('heading', { name: /^Gloses Terms/ })).not.toBeInTheDocument()
        })
    })

    describe('When there is a problem while fetching gloses', () => {
        beforeEach(() => {
            render(<GlossTermsList loading={true} glosesList={[]} error={'Une erreur est survenue.'} />)
        })
        it('should display an error message', () => {
            expect(screen.getByText(/Une erreur est survenue./i)).toBeInTheDocument()
        })
    })

    describe('When the gloses cannot be read', () => {
        it('should not tell that there is no glose', () => {
            render(<GlossTermsList loading={false} glosesList={[]} error={'Une erreur est survenue.'} />)

            expect(screen.queryByText('Aucune glose pour le moment')).not.toBeInTheDocument()
        })

        it('should display no title over a list that could not be read', () => {
            render(<GlossTermsList loading={false} glosesList={[]} error={'Une erreur est survenue.'} />)

            expect(screen.queryByRole('heading', { name: /^Gloses Terms/ })).not.toBeInTheDocument()
        })
    })

    describe('When gloses are loaded', () => {
        it('should not tell that there is no glose', () => {
            render(<GlossTermsList loading={false} glosesList={glosesDto} error={''} />)

            expect(screen.queryByText('Aucune glose pour le moment')).not.toBeInTheDocument()
        })
    })
})
