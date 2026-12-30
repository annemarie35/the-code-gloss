import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TagsPage from '@/src/pages/tags'
import { getTagCloud } from '@/src/client/api/tags-api'
import type { TagCloudDto } from '@/src/adapters/presenters/tag-cloud-presenter'

vi.mock('@/src/client/api/tags-api', () => ({ getTagCloud: vi.fn() }))

const precedes = (first: HTMLElement, second: HTMLElement) =>
    Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

const CLOUD: TagCloudDto = {
    tags: [
        { name: 'Agile', total: 3, gloses: 2, people: 1, quotes: 0 },
        { name: 'Testing', total: 1, gloses: 1, people: 0, quotes: 0 }
    ],
    themes: [{ theme: 'SOFTWARE_ENGINEERING', total: 2, gloses: 2, people: 0, quotes: 0 }]
}

const cloudBlock = () => screen.getByRole('heading', { level: 1 }).parentElement as HTMLElement

const findCloud = () => screen.findByRole('heading', { level: 1, name: /\(\d+\)/ })

const shownLabels = () =>
    within(within(cloudBlock()).getByRole('list'))
        .getAllByRole('listitem')
        .map((item) => item.firstElementChild?.textContent)

describe('Tags page', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.mocked(getTagCloud).mockResolvedValue({ cloud: CLOUD, error: null })
    })

    it('should open on the question box, before the filter of the cloud', async () => {
        render(<TagsPage />)
        await findCloud()

        const question = screen.getByRole('textbox', { name: 'Your question' })

        expect(precedes(question, screen.getByRole('radio', { name: 'Tags et thèmes' }))).toBe(true)
        expect(screen.getByRole('button', { name: 'Ask' })).toBeInTheDocument()
    })

    it('should tell the cloud is loading until it is read', async () => {
        render(<TagsPage />)

        expect(screen.getByText('Chargement des données en cours')).toBeInTheDocument()
        expect(await screen.findByRole('heading', { level: 1, name: 'Tags & Thèmes (3)' })).toBeInTheDocument()
        expect(screen.queryByText('Chargement des données en cours')).not.toBeInTheDocument()
    })

    it('should show the tags and the themes together at first, in alphabetical order', async () => {
        render(<TagsPage />)

        await findCloud()
        expect(screen.getByRole('radio', { name: 'Tags et thèmes' })).toBeChecked()
        expect(shownLabels()).toEqual(['Agile', 'SOFTWARE ENGINEERING', 'Testing'])
    })

    it('should show only the tags with the Tags choice', async () => {
        render(<TagsPage />)
        await findCloud()

        await userEvent.click(screen.getByRole('radio', { name: 'Tags' }))

        expect(shownLabels()).toEqual(['Agile', 'Testing'])
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tags (2)')
    })

    it('should show only the themes with the Thèmes choice', async () => {
        render(<TagsPage />)
        await findCloud()

        await userEvent.click(screen.getByRole('radio', { name: 'Thèmes' }))

        expect(shownLabels()).toEqual(['SOFTWARE ENGINEERING'])
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Thèmes (1)')
    })

    it('should name the block after the choice of the filter', async () => {
        render(<TagsPage />)
        await findCloud()
        const title = () => screen.getByRole('heading', { level: 1 }).textContent

        expect(title()).toBe('Tags & Thèmes (3)')
        await userEvent.click(screen.getByRole('radio', { name: 'Tags' }))
        expect(title()).toBe('Tags (2)')
        await userEvent.click(screen.getByRole('radio', { name: 'Thèmes' }))
        expect(title()).toBe('Thèmes (1)')
        await userEvent.click(screen.getByRole('radio', { name: 'Tags et thèmes' }))
        expect(title()).toBe('Tags & Thèmes (3)')
    })

    it('should say there is no tag yet when nothing is labelled', async () => {
        vi.mocked(getTagCloud).mockResolvedValue({ cloud: { tags: [], themes: [] }, error: null })
        render(<TagsPage />)

        expect(await screen.findByText('Aucun tag pour le moment')).toBeInTheDocument()
    })

    it('should say there is no theme yet when the Thèmes choice finds none', async () => {
        vi.mocked(getTagCloud).mockResolvedValue({ cloud: { tags: CLOUD.tags, themes: [] }, error: null })
        render(<TagsPage />)
        await findCloud()

        await userEvent.click(screen.getByRole('radio', { name: 'Thèmes' }))

        expect(screen.getByText('Aucun thème pour le moment')).toBeInTheDocument()
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Thèmes$/)
    })

    it('should display the error when the cloud cannot be read', async () => {
        const error = 'Trop de lectures des tags, réessaie dans une minute'
        vi.mocked(getTagCloud).mockResolvedValue({ cloud: { tags: [], themes: [] }, error })
        render(<TagsPage />)

        expect(await screen.findByText(error)).toBeInTheDocument()
        expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
    })
})
