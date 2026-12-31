import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PeopleList from '@/src/components/people-list'
import type { PersonDto } from '@/src/adapters/presenters/person-presenter'

const people: PersonDto[] = [
    {
        id: 1,
        firstName: 'Ada',
        lastName: 'Lovelace',
        nickname: 'ada_codes',
        blogUrl: 'https://ada.dev',
        linkedinUrl: 'https://linkedin.com/in/ada',
        biography: 'First programmer',
        yearOfBirth: 1815,
        tags: 'pioneer, math',
        themes: [],
        createdAt: '2000-02-01T12:00:00.000Z'
    }
]

describe('People List', () => {
    describe('Displays a people list', () => {
        beforeEach(() => {
            render(<PeopleList loading={false} peopleList={[]} error={''} />)
        })

        it('does not display a loading message by default', () => {
            expect(screen.queryByText(/Chargement des données en cours/i)).not.toBeInTheDocument()
        })

        it('keeps the title of an empty list', () => {
            expect(screen.getByRole('heading', { level: 1, name: 'People' })).toBeInTheDocument()
        })
    })

    describe('Add a person button', () => {
        it('should lead to the form of the people page, not to the home page', () => {
            render(<PeopleList loading={false} peopleList={people} error={''} />)

            expect(screen.getByRole('link', { name: 'Add a person' })).toHaveAttribute('href', '/people#add-people')
        })

        it('should stand on the line of the title, after it', () => {
            render(<PeopleList loading={false} peopleList={people} error={''} />)

            const addLink = screen.getByRole('link', { name: 'Add a person' })
            const title = screen.getByRole('heading', { level: 1, name: 'People (1)' })

            expect(addLink.parentElement).toBe(title.parentElement)
            expect(title.compareDocumentPosition(addLink) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        })

        it('should stay when there is no person yet', () => {
            render(<PeopleList loading={false} peopleList={[]} error={''} />)

            expect(screen.getByRole('link', { name: 'Add a person' })).toBeInTheDocument()
        })
    })

    describe('When the list is empty for another reason', () => {
        it('should display the message given in place of the default one', () => {
            render(
                <PeopleList loading={false} peopleList={[]} error={''} emptyMessage="Aucune personne pour ces thèmes" />
            )

            expect(screen.getByText('Aucune personne pour ces thèmes')).toBeInTheDocument()
        })
    })

    describe('When people are not loaded yet', () => {
        beforeEach(() => {
            render(<PeopleList loading={true} peopleList={[]} error={''} />)
        })

        it('displays a loading message', () => {
            expect(screen.queryByText(/Chargement des données en cours/i)).toBeInTheDocument()
        })

        it('displays no title yet', () => {
            expect(screen.queryByRole('heading', { name: 'People' })).not.toBeInTheDocument()
        })
    })

    describe('When there is a problem while fetching people', () => {
        beforeEach(() => {
            render(<PeopleList loading={false} peopleList={[]} error={'Une erreur est survenue.'} />)
        })

        it('should display an error message', () => {
            expect(screen.getByText(/Une erreur est survenue./i)).toBeInTheDocument()
        })

        it('should display no title over a list that could not be read', () => {
            expect(screen.queryByRole('heading', { name: 'People' })).not.toBeInTheDocument()
        })
    })

    describe('When people are loaded', () => {
        beforeEach(() => {
            render(<PeopleList loading={false} peopleList={people} error={''} />)
        })

        it('should display the person full name via PeopleGrid', () => {
            expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
        })

        it('should display the person biography', () => {
            expect(screen.getByText('First programmer')).toBeInTheDocument()
        })
    })

    describe('When onDelete is provided', () => {
        it('should not show delete button when onDelete is not provided', () => {
            render(<PeopleList loading={false} peopleList={people} error={''} />)

            expect(screen.queryByRole('button', { name: /Supprimer/i })).not.toBeInTheDocument()
        })

        it('should show delete button when onDelete is provided', () => {
            const onDelete = vi.fn()
            render(<PeopleList loading={false} peopleList={people} error={''} onDelete={onDelete} />)

            expect(screen.getByRole('button', { name: /Supprimer Ada Lovelace/i })).toBeInTheDocument()
        })

        it('should call onDelete with person id once the deletion is confirmed', async () => {
            const onDelete = vi.fn(async (): Promise<string | null> => null)
            render(<PeopleList loading={false} peopleList={people} error={''} onDelete={onDelete} />)

            await userEvent.click(screen.getByRole('button', { name: 'Supprimer Ada Lovelace' }))
            await userEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement Ada Lovelace' }))

            expect(onDelete).toHaveBeenCalledWith(1)
        })
    })
})
