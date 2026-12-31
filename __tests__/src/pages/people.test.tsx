import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import PeoplePage from '@/src/pages/people'
import { addPerson, deletePerson, listPeople } from '@/src/client/api/people-api'
import { toPersonDto } from '@/src/adapters/presenters/person-presenter'
import { aPerson } from '@/__tests__/fakes/in-memory-person-repository'
import type { PropsWithChildren } from 'react'

vi.mock('next/head', () => ({ default: ({ children }: PropsWithChildren) => <>{children}</> }))

const precedes = (first: HTMLElement, second: HTMLElement) =>
    Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

vi.mock('@/src/client/api/people-api', () => ({ listPeople: vi.fn(), addPerson: vi.fn(), deletePerson: vi.fn() }))

const ada = toPersonDto(aPerson())
const grace = toPersonDto(aPerson({ id: 2, firstName: 'Grace', lastName: 'Hopper' }))
const READ_ONLY = 'Le site est en lecture seule pour le moment'
const TOO_MANY_READS = 'Trop de lectures des personnes, réessaie dans une minute'

type PeopleRead = Awaited<ReturnType<typeof listPeople>>

const pendingRead = () => {
    let answer: (read: PeopleRead) => void = () => {}
    vi.mocked(listPeople).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    return (people: PeopleRead['people']) => act(async () => answer({ people, error: null }))
}

const clickDelete = async (fullName: string) => {
    await userEvent.click(screen.getByRole('button', { name: `Supprimer ${fullName}` }))
    await userEvent.click(screen.getByRole('button', { name: `Supprimer définitivement ${fullName}` }))
}

const addAda = async () => {
    await userEvent.type(screen.getByRole('textbox', { name: /first name/i }), 'Ada')
    await userEvent.type(screen.getByRole('textbox', { name: /last name/i }), 'Lovelace')
    await userEvent.type(screen.getByRole('textbox', { name: /tags/i }), 'pioneer')
    await userEvent.click(screen.getByRole('button', { name: /ajouter/i }))
}

describe('People', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.mocked(listPeople).mockResolvedValue({ people: [], error: null })
        vi.mocked(addPerson).mockResolvedValue({ person: ada, error: null })
        vi.mocked(deletePerson).mockResolvedValue({ error: null })
    })

    it('should render People page', () => {
        render(<PeoplePage />)

        expect(document.title).toBe('People · The Code Gloss')
    })

    it('should open on the question box, then the theme filter', async () => {
        render(<PeoplePage />)
        await screen.findByRole('heading', { level: 1, name: 'People' })

        const question = screen.getByRole('textbox', { name: 'Your question' })

        expect(precedes(question, screen.getByRole('button', { name: 'OPS' }))).toBe(true)
        expect(screen.getByRole('button', { name: 'Ask' })).toBeInTheDocument()
    })

    it('should put the form to add a person after the people, where their Add a person button leads', async () => {
        vi.mocked(listPeople).mockResolvedValue({ people: [ada], error: null })
        render(<PeoplePage />)

        const title = await screen.findByRole('heading', { level: 1, name: 'People (1)' })

        expect(precedes(screen.getByText('Ada Lovelace'), screen.getByTestId('people-form'))).toBe(true)
        expect(precedes(title, screen.getByTestId('people-form'))).toBe(true)
    })

    it('should display a loading message while fetching people', () => {
        render(<PeoplePage />)

        expect(screen.queryByText(/Chargement des données en cours/i)).toBeInTheDocument()
    })

    it('should display the people', async () => {
        vi.mocked(listPeople).mockResolvedValue({ people: [ada], error: null })
        render(<PeoplePage />)

        expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument()
    })

    it('should display the error received when the people cannot be read', async () => {
        vi.mocked(listPeople).mockResolvedValue({ people: [], error: TOO_MANY_READS })
        render(<PeoplePage />)

        expect(await screen.findByText(TOO_MANY_READS)).toBeInTheDocument()
        expect(screen.queryByText(/Chargement des données en cours/i)).not.toBeInTheDocument()
        expect(screen.queryByText('Aucune personne pour le moment')).not.toBeInTheDocument()
    })

    describe('theme filter', () => {
        const themeButton = (theme: string) => screen.getByRole('button', { name: theme })

        it('should keep only the people of a selected theme, and show them all again once it is unselected', async () => {
            const kent = toPersonDto(aPerson({ id: 3, firstName: 'Kent', lastName: 'Beck', themes: ['TEST', 'CRAFT'] }))
            vi.mocked(listPeople).mockResolvedValue({ people: [ada, kent], error: null })
            render(<PeoplePage />)
            await screen.findByText('Ada Lovelace')

            await userEvent.click(themeButton('TEST'))

            expect(themeButton('TEST')).toHaveAttribute('aria-pressed', 'true')
            expect(screen.getByText('Kent Beck')).toBeInTheDocument()
            expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument()

            await userEvent.click(themeButton('TEST'))

            expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
            expect(screen.getByText('Kent Beck')).toBeInTheDocument()
        })

        it('should tell that nobody has the selected themes', async () => {
            vi.mocked(listPeople).mockResolvedValue({ people: [ada], error: null })
            render(<PeoplePage />)
            await screen.findByText('Ada Lovelace')

            await userEvent.click(themeButton('DDD'))

            expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument()
            expect(screen.getByText('Aucune personne pour ces thèmes')).toBeInTheDocument()
            expect(screen.queryByText('Aucune personne pour le moment')).not.toBeInTheDocument()
        })

        it('should still tell that there is nobody yet once a theme is selected, since the filter hides nobody', async () => {
            render(<PeoplePage />)
            await screen.findByText('Aucune personne pour le moment')

            await userEvent.click(themeButton('CRAFT'))

            expect(screen.getByText('Aucune personne pour le moment')).toBeInTheDocument()
            expect(screen.queryByText('Aucune personne pour ces thèmes')).not.toBeInTheDocument()
        })
    })

    it('should tell that there is nobody yet once the people are read', async () => {
        render(<PeoplePage />)

        expect(screen.queryByText('Aucune personne pour le moment')).not.toBeInTheDocument()
        expect(await screen.findByText('Aucune personne pour le moment')).toBeInTheDocument()
    })

    it('should refetch people list after a person is successfully added', async () => {
        render(<PeoplePage />)

        await addAda()

        await waitFor(() => {
            expect(listPeople).toHaveBeenCalledTimes(2)
        })
    })

    it('should drop the error once the people can be read again', async () => {
        vi.mocked(listPeople).mockResolvedValueOnce({ people: [], error: TOO_MANY_READS })
        render(<PeoplePage />)
        await screen.findByText(TOO_MANY_READS)
        vi.mocked(listPeople).mockResolvedValueOnce({ people: [ada], error: null })

        await addAda()

        expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument()
        expect(screen.queryByText(TOO_MANY_READS)).not.toBeInTheDocument()
    })

    it('should keep the people on screen when they cannot be read again', async () => {
        vi.mocked(listPeople).mockResolvedValueOnce({ people: [ada], error: null })
        render(<PeoplePage />)
        await screen.findByText('Ada Lovelace')
        vi.mocked(listPeople).mockResolvedValueOnce({ people: [], error: TOO_MANY_READS })

        await addAda()

        expect(await screen.findByText(TOO_MANY_READS)).toBeInTheDocument()
        expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    })

    it('should refetch the people after each add, even of two people with the same first name', async () => {
        render(<PeoplePage />)

        await addAda()
        await waitFor(() => expect(listPeople).toHaveBeenCalledTimes(2))
        await addAda()

        await waitFor(() => expect(listPeople).toHaveBeenCalledTimes(3))
    })

    describe('deletion', () => {
        beforeEach(() => {
            vi.mocked(listPeople).mockResolvedValueOnce({ people: [ada, grace], error: null })
        })

        it('should remove the card of a deleted person only', async () => {
            render(<PeoplePage />)
            await screen.findByText('Ada Lovelace')

            await clickDelete('Ada Lovelace')

            expect(deletePerson).toHaveBeenCalledExactlyOnceWith(ada.id)
            expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument()
            expect(screen.getByText('Grace Hopper')).toBeInTheDocument()
        })

        it('should give the focus to the title of the list once a person is deleted', async () => {
            render(<PeoplePage />)
            await screen.findByText('Ada Lovelace')

            await clickDelete('Ada Lovelace')

            expect(screen.getByRole('heading', { level: 1, name: /^People/ })).toHaveFocus()
        })

        it('should keep the title of the list, with the focus, once the last person is deleted', async () => {
            vi.mocked(listPeople)
                .mockReset()
                .mockResolvedValue({ people: [ada], error: null })
            render(<PeoplePage />)
            await screen.findByText('Ada Lovelace')

            await clickDelete('Ada Lovelace')

            expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument()
            expect(screen.getByRole('heading', { level: 1, name: /^People/ })).toHaveFocus()
        })

        it('should delete nothing until the deletion is confirmed', async () => {
            render(<PeoplePage />)
            await screen.findByText('Ada Lovelace')

            await userEvent.click(screen.getByRole('button', { name: 'Supprimer Ada Lovelace' }))

            expect(deletePerson).not.toHaveBeenCalled()
            expect(screen.getByRole('dialog', { name: 'Supprimer Ada Lovelace ?' })).toBeInTheDocument()
        })

        it('should keep the card and tell why when the deletion fails, until the next attempt', async () => {
            vi.mocked(deletePerson).mockResolvedValueOnce({ error: READ_ONLY })
            render(<PeoplePage />)
            await screen.findByText('Ada Lovelace')

            await clickDelete('Ada Lovelace')

            expect(screen.getByRole('alert')).toHaveTextContent(READ_ONLY)
            expect(screen.getByRole('heading', { level: 2, name: 'Ada Lovelace' })).toBeInTheDocument()

            vi.mocked(deletePerson).mockReturnValueOnce(new Promise(() => {}))
            await userEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement Ada Lovelace' }))

            expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })

        it('should send one deletion for double clicks, and let the visitor try again after a failure', async () => {
            let answer: (response: { error: string | null }) => void = () => {}
            vi.mocked(deletePerson).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
            render(<PeoplePage />)
            await screen.findByText('Ada Lovelace')

            await userEvent.dblClick(screen.getByRole('button', { name: 'Supprimer Ada Lovelace' }))
            await userEvent.dblClick(screen.getByRole('button', { name: 'Supprimer définitivement Ada Lovelace' }))

            expect(deletePerson).toHaveBeenCalledExactlyOnceWith(ada.id)
            expect(screen.getByRole('button', { name: 'Supprimer définitivement Ada Lovelace' })).toHaveAttribute(
                'aria-disabled',
                'true'
            )

            await act(async () => answer({ error: READ_ONLY }))

            expect(screen.getByRole('button', { name: 'Supprimer définitivement Ada Lovelace' })).toHaveAttribute(
                'aria-disabled',
                'false'
            )
        })

        it('should not bring a deleted person back with a late answer, nor lose an added one', async () => {
            render(<PeoplePage />)
            await screen.findByText('Ada Lovelace')
            const answerLateRead = pendingRead()
            await addAda()
            await waitFor(() => expect(listPeople).toHaveBeenCalledTimes(2))

            await clickDelete('Ada Lovelace')
            const linus = toPersonDto(aPerson({ id: 3, firstName: 'Linus', lastName: 'Torvalds' }))
            await answerLateRead([linus, ada, grace])

            expect(screen.getByText('Linus Torvalds')).toBeInTheDocument()
            expect(screen.getByText('Grace Hopper')).toBeInTheDocument()
            expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument()
        })
    })

    it('should ignore the answer of a read when a later one was sent', async () => {
        const answerFirstRead = pendingRead()
        render(<PeoplePage />)
        vi.mocked(listPeople).mockResolvedValueOnce({ people: [ada, grace], error: null })
        await addAda()
        await screen.findByText('Grace Hopper')

        await answerFirstRead([ada])

        expect(screen.getByText('Grace Hopper')).toBeInTheDocument()
    })
})
