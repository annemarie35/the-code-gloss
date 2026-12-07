import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import PeoplePage from '@/src/pages/people'
import { addPerson } from '@/src/actions/people-actions'
import { listPeople } from '@/src/client/api/people-api'
import { toPersonDto } from '@/src/adapters/presenters/person-presenter'
import { aPerson } from '@/__tests__/fakes/in-memory-person-repository'

vi.mock('@/src/client/api/people-api', () => ({ listPeople: vi.fn() }))
vi.mock('@/src/actions/people-actions', () => ({ addPerson: vi.fn(), deletePerson: vi.fn() }))

const ada = toPersonDto(aPerson())
const TOO_MANY_READS = 'Trop de lectures des personnes, réessaie dans une minute'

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
})
