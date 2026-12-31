import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PeopleGrid, { transformPeople } from '@/src/components/people-grid'
import type { PersonDto } from '@/src/adapters/presenters/person-presenter'

const mockPeople: PersonDto[] = [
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
        themes: ['COMPUTER_SCIENCE', 'CRAFT'],
        createdAt: '2023-05-10T00:00:00.000Z'
    },
    {
        id: 2,
        firstName: 'Grace',
        lastName: 'Hopper',
        nickname: null,
        blogUrl: null,
        linkedinUrl: null,
        biography: 'Invented the compiler',
        yearOfBirth: 1906,
        tags: 'compiler',
        themes: [],
        createdAt: '2023-06-15T00:00:00.000Z'
    }
]

describe('PeopleGrid Component', () => {
    beforeEach(() => {
        document.body.innerHTML = ''
    })

    it('should render with default data when no props are provided', () => {
        render(<PeopleGrid />)
        expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
        expect(screen.getByText('First programmer')).toBeInTheDocument()
    })

    it('should render people from provided props', () => {
        render(<PeopleGrid people={mockPeople} />)

        expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
        expect(screen.getByText('Grace Hopper')).toBeInTheDocument()
        expect(screen.getByText('First programmer')).toBeInTheDocument()
        expect(screen.getByText('Invented the compiler')).toBeInTheDocument()
    })

    it('should count the people in the title', () => {
        render(<PeopleGrid people={mockPeople} />)

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^People \(2\)$/)
    })

    it('should tell that there is nobody yet, under the title', () => {
        render(<PeopleGrid people={[]} />)

        expect(screen.getByRole('heading', { level: 1, name: 'People' })).toBeInTheDocument()
        expect(screen.getByText('Aucune personne pour le moment')).toBeInTheDocument()
    })

    it('should display the message given in place of the default one, when the list is empty', () => {
        render(<PeopleGrid people={[]} emptyMessage="Aucune personne pour ces thèmes" />)

        expect(screen.getByText('Aucune personne pour ces thèmes')).toBeInTheDocument()
        expect(screen.queryByText('Aucune personne pour le moment')).not.toBeInTheDocument()
    })

    it('should not tell that there is nobody when people are listed', () => {
        render(<PeopleGrid people={mockPeople} />)

        expect(screen.queryByText('Aucune personne pour le moment')).not.toBeInTheDocument()
    })

    it('should format dates correctly', () => {
        render(<PeopleGrid people={mockPeople} />)

        expect(screen.getByText(/10 mai 2023/)).toBeInTheDocument()
        expect(screen.getByText(/15 juin 2023/)).toBeInTheDocument()
    })

    it('should display no date for a person without one', () => {
        render(<PeopleGrid people={[{ ...mockPeople[0], createdAt: null }]} />)

        expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
        expect(screen.queryByText(/Ajouté le/)).not.toBeInTheDocument()
    })

    it('should display tags for each person', () => {
        render(<PeopleGrid people={mockPeople} />)

        expect(screen.getByText('pioneer')).toBeInTheDocument()
        expect(screen.getByText('math')).toBeInTheDocument()
        expect(screen.getByText('compiler')).toBeInTheDocument()
    })

    it('should list the themes of a person on its card', () => {
        render(<PeopleGrid people={mockPeople} />)

        const ada = within(screen.getByRole('heading', { name: 'Ada Lovelace' }).parentElement!)
        const themes = ada.getByRole('list', { name: 'Thèmes' })
        expect(
            within(themes)
                .getAllByRole('listitem')
                .map((item) => item.textContent)
        ).toEqual(['COMPUTER SCIENCE', 'CRAFT'])
    })

    it('should list no theme when a person has none', () => {
        render(<PeopleGrid people={mockPeople} />)

        const grace = within(screen.getByRole('heading', { name: 'Grace Hopper' }).parentElement!)
        expect(grace.queryByRole('list', { name: 'Thèmes' })).not.toBeInTheDocument()
    })

    it('should display nickname with @ prefix', () => {
        render(<PeopleGrid people={mockPeople} />)

        expect(screen.getByText('@ada_codes')).toBeInTheDocument()
    })

    it('should display blog and linkedin links', () => {
        render(<PeopleGrid people={mockPeople} />)

        expect(screen.getByRole('link', { name: 'Blog' })).toHaveAttribute('href', 'https://ada.dev')
        expect(screen.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://linkedin.com/in/ada')
    })

    it('should make no link of a stored address that is not on the web', () => {
        const person = { ...mockPeople[0], blogUrl: 'javascript:alert(1)', linkedinUrl: 'data:text/html,a' }
        render(<PeopleGrid people={[person]} />)

        const card = screen.getByRole('heading', { level: 2, name: 'Ada Lovelace' }).parentElement as HTMLElement

        expect(within(card).queryByRole('link')).not.toBeInTheDocument()
    })

    it('should not show delete buttons when onDelete is not provided', () => {
        render(<PeopleGrid people={mockPeople} />)

        expect(screen.queryByRole('button', { name: /Supprimer/i })).not.toBeInTheDocument()
    })

    it('should show a delete button per card when onDelete is provided', () => {
        const onDelete = vi.fn()
        render(<PeopleGrid people={mockPeople} onDelete={onDelete} />)

        const deleteButtons = screen.getAllByRole('button', { name: /Supprimer/i })
        expect(deleteButtons).toHaveLength(mockPeople.length)
    })

    it('should ask for a confirmation before calling onDelete', async () => {
        const onDelete = vi.fn(async (): Promise<string | null> => null)
        render(<PeopleGrid people={mockPeople} onDelete={onDelete} />)

        await userEvent.click(screen.getByRole('button', { name: 'Supprimer Ada Lovelace' }))

        expect(onDelete).not.toHaveBeenCalled()

        await userEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement Ada Lovelace' }))

        expect(onDelete).toHaveBeenCalledExactlyOnceWith(1)
    })

    it('should display the deletion error in the confirmation of its person', async () => {
        const onDelete = vi.fn(async (): Promise<string | null> => 'Suppression refusée')
        render(<PeopleGrid people={mockPeople} onDelete={onDelete} />)

        await userEvent.click(screen.getByRole('button', { name: 'Supprimer Grace Hopper' }))
        await userEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement Grace Hopper' }))

        expect(screen.getByRole('dialog', { name: 'Supprimer Grace Hopper ?' })).toHaveTextContent(
            'Suppression refusée'
        )
        expect(screen.getAllByRole('alert')).toHaveLength(1)
    })

    it('should apply responsive grid layout', () => {
        const { container } = render(<PeopleGrid people={mockPeople} />)

        const gridElement = container.querySelector('.grid')

        expect(gridElement).toHaveClass('grid')
        expect(gridElement).toHaveClass('grid-cols-1')
        expect(gridElement).toHaveClass('md:grid-cols-2')
        expect(gridElement).toHaveClass('lg:grid-cols-3')
    })

    describe('transformPeople', () => {
        it('should map people to PersonCard format', () => {
            const result = transformPeople(mockPeople)

            expect(result).toEqual([
                {
                    id: 1,
                    fullName: 'Ada Lovelace',
                    nickname: 'ada_codes',
                    biography: 'First programmer',
                    yearOfBirth: 1815,
                    blogUrl: 'https://ada.dev',
                    linkedinUrl: 'https://linkedin.com/in/ada',
                    tags: ['pioneer', 'math'],
                    themes: ['COMPUTER_SCIENCE', 'CRAFT'],
                    createdAt: '2023-05-10T00:00:00.000Z'
                },
                {
                    id: 2,
                    fullName: 'Grace Hopper',
                    nickname: null,
                    biography: 'Invented the compiler',
                    yearOfBirth: 1906,
                    blogUrl: null,
                    linkedinUrl: null,
                    tags: ['compiler'],
                    themes: [],
                    createdAt: '2023-06-15T00:00:00.000Z'
                }
            ])
        })

        it('should handle person with no last name', () => {
            const person: PersonDto = {
                id: 3,
                firstName: 'Linus',
                lastName: null,
                nickname: null,
                blogUrl: null,
                linkedinUrl: null,
                biography: null,
                yearOfBirth: null,
                tags: null,
                themes: [],
                createdAt: '2023-01-01T00:00:00.000Z'
            }
            const result = transformPeople([person])

            expect(result[0].fullName).toBe('Linus')
            expect(result[0].tags).toEqual([])
        })

        it('should put no space before the last name of a person without a first name', () => {
            expect(transformPeople([{ ...mockPeople[0], firstName: '' }])[0].fullName).toBe('Lovelace')
        })

        it.each([
            ['no tag', '', []],
            ['a trailing comma', 'pioneer,', ['pioneer']],
            ['a blank tag between two others', 'pioneer, , math', ['pioneer', 'math']]
        ])('should leave out the empty tags with %s', (_label, tags, expected) => {
            expect(transformPeople([{ ...mockPeople[0], tags }])[0].tags).toEqual(expected)
        })
    })
})
