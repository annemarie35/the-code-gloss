import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import PeoplePage from '@/src/pages/people'
import { addPerson } from '@/src/actions/people-actions'
import { deletePerson, listPeople } from '@/src/client/api/people-api'
import { toPersonDto } from '@/src/adapters/presenters/person-presenter'
import { aPerson } from '@/__tests__/fakes/in-memory-person-repository'

vi.mock('@/src/client/api/people-api', () => ({ listPeople: vi.fn(), deletePerson: vi.fn() }))
vi.mock('@/src/actions/people-actions', () => ({ addPerson: vi.fn() }))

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

const clickDelete = (fullName: string) => userEvent.click(screen.getByRole('button', { name: `Supprimer ${fullName}` }))

const addAda = async () => {
    vi.mocked(addPerson).mockResolvedValueOnce({ message: 'Ada ajouté(e) avec succès', error: null })

    await userEvent.type(screen.getByRole('textbox', { name: /first name/i }), 'Ada')
    await userEvent.type(screen.getByRole('textbox', { name: /last name/i }), 'Lovelace')
    await userEvent.type(screen.getByRole('textbox', { name: /tags/i }), 'pioneer')
    await userEvent.click(screen.getByRole('button', { name: /ajouter/i }))
}

describe('People', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.mocked(listPeople).mockResolvedValue({ people: [], error: null })
        vi.mocked(addPerson).mockResolvedValue({ message: null, error: null })
        vi.mocked(deletePerson).mockResolvedValue({ error: null })
    })

    it('should render People page', () => {
        render(<PeoplePage />)

        expect(screen.getByRole('heading', { level: 2, name: 'People' })).toBeDefined()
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

        it('should keep the card and tell why when the deletion fails, until the next attempt', async () => {
            vi.mocked(deletePerson).mockResolvedValueOnce({ error: READ_ONLY })
            render(<PeoplePage />)
            await screen.findByText('Ada Lovelace')

            await clickDelete('Ada Lovelace')

            expect(screen.getByRole('alert')).toHaveTextContent(READ_ONLY)
            expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()

            vi.mocked(deletePerson).mockReturnValueOnce(new Promise(() => {}))
            await clickDelete('Ada Lovelace')

            expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })

        it('should send one deletion for a double click, and let the visitor try again after a failure', async () => {
            let answer: (response: { error: string | null }) => void = () => {}
            vi.mocked(deletePerson).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
            render(<PeoplePage />)
            await screen.findByText('Ada Lovelace')

            await userEvent.dblClick(screen.getByRole('button', { name: 'Supprimer Ada Lovelace' }))

            expect(deletePerson).toHaveBeenCalledOnce()
            expect(screen.getByRole('button', { name: 'Supprimer Ada Lovelace' })).toBeDisabled()
            expect(screen.getByRole('button', { name: 'Supprimer Grace Hopper' })).toBeEnabled()

            await act(async () => answer({ error: READ_ONLY }))

            expect(screen.getByRole('button', { name: 'Supprimer Ada Lovelace' })).toBeEnabled()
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
