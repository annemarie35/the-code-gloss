import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RevisionSheetDialog from '@/src/components/revision-sheet-dialog'
import { generateRevisionSheet, RevisionSheetResponse } from '@/src/client/api/revision-sheets-api'

vi.mock('@/src/client/api/revision-sheets-api', () => ({ generateRevisionSheet: vi.fn() }))

const generateMock = vi.mocked(generateRevisionSheet)

const SHEET = 'Définition en une phrase\nDDD modélise le logiciel au plus près du métier.'
const READ_ONLY = 'Le site est en lecture seule pour le moment'

const deferred = () => {
    let resolve: (response: RevisionSheetResponse) => void = () => {}
    const promise = new Promise<RevisionSheetResponse>((done) => (resolve = done))
    return { promise, resolve }
}

const setUp = () => {
    const user = userEvent.setup()
    render(<RevisionSheetDialog gloseId={7} gloseTitle="DDD" />)
    const dialog = screen.getByRole('dialog', { hidden: true })
    const open = () => user.click(screen.getByRole('button', { name: 'Fiche de révision' }))
    const generate = (name = 'Générer') => user.click(screen.getByRole('button', { name }))
    return { user, dialog, open, generate }
}

describe('RevisionSheetDialog', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        generateMock.mockResolvedValue({ revisionSheet: SHEET, error: null })
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('should offer a button that tells it generates a revision sheet with Claude', () => {
        setUp()

        expect(screen.getByRole('button', { name: 'Fiche de révision' })).toHaveAccessibleDescription(
            'Générer une fiche de révision avec Claude'
        )
    })

    it('should open a modal dialog named after the glose, with French chosen and nothing generated yet', async () => {
        const { dialog, open } = setUp()
        expect(dialog).not.toHaveAttribute('open')

        await open()

        expect(dialog).toHaveAttribute('open')
        expect(dialog).toHaveAccessibleName('Fiche de révision : DDD')
        expect(screen.getByRole('radio', { name: 'Français' })).toBeChecked()
        expect(screen.getByRole('radio', { name: 'Français' })).toHaveFocus()
        expect(screen.getByRole('radio', { name: 'English' })).not.toBeChecked()
        expect(generateMock).not.toHaveBeenCalled()
    })

    it('should generate the sheet in the language chosen, and show it as plain text', async () => {
        const { user, open, generate } = setUp()
        await open()

        await user.click(screen.getByRole('radio', { name: 'English' }))
        await generate()

        expect(generateMock).toHaveBeenCalledWith(7, 'en')
        const sheet = screen.getByText(/DDD modélise le logiciel/)
        expect(sheet).toHaveTextContent(SHEET.replace('\n', ' '))
        expect(sheet).toHaveClass('whitespace-pre-wrap')
    })

    it('should never read the sheet as HTML', async () => {
        generateMock.mockResolvedValue({ revisionSheet: '<b>DDD</b> en une phrase', error: null })
        const { open, generate } = setUp()
        await open()

        await generate()

        expect(screen.getByText('<b>DDD</b> en une phrase')).toBeInTheDocument()
    })

    it('should announce the generation and refuse a second click while it runs', async () => {
        const pending = deferred()
        generateMock.mockReturnValue(pending.promise)
        const { open, generate } = setUp()
        await open()

        await generate()

        expect(screen.getByRole('status')).toHaveTextContent('Génération de la fiche en cours')
        const busy = screen.getByRole('button', { name: 'Génération…' })
        expect(busy).toHaveAttribute('aria-disabled', 'true')
        await userEvent.click(busy)
        expect(generateMock).toHaveBeenCalledTimes(1)

        await act(async () => pending.resolve({ revisionSheet: SHEET, error: null }))
        expect(screen.getByText('Fiche générée')).toHaveAttribute('role', 'status')
    })

    it('should generate the sheet again on demand, in the language chosen then', async () => {
        const { user, open, generate } = setUp()
        await open()
        await generate()

        await user.click(screen.getByRole('radio', { name: 'English' }))
        await generate('Régénérer')

        expect(generateMock).toHaveBeenNthCalledWith(1, 7, 'fr')
        expect(generateMock).toHaveBeenNthCalledWith(2, 7, 'en')
    })

    it('should show the message of the api when no sheet can be generated, read-only mode included', async () => {
        generateMock.mockResolvedValue({ revisionSheet: null, error: READ_ONLY, code: 'read-only' })
        const { open, generate } = setUp()
        await open()

        await generate()

        expect(screen.getByRole('alert')).toHaveTextContent(READ_ONLY)
        expect(screen.queryByRole('button', { name: 'Copier la fiche' })).not.toBeInTheDocument()
    })

    it('should copy the sheet and say so, then clear the message', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true })
        const { user, open, generate } = setUp()
        await open()
        await generate()

        await user.click(screen.getByRole('button', { name: 'Copier la fiche' }))

        expect(await navigator.clipboard.readText()).toBe(SHEET)
        const copyStatus = screen.getAllByRole('status').find((status) => status.textContent?.includes('Copiée'))
        expect(copyStatus).toBeDefined()
        await act(async () => vi.advanceTimersByTime(2000))
        expect(copyStatus).toHaveTextContent('')
    })

    it('should say when the sheet cannot be copied, without disabling the button', async () => {
        const { user, open, generate } = setUp()
        await open()
        await generate()
        vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))

        await user.click(screen.getByRole('button', { name: 'Copier la fiche' }))

        expect(await screen.findByText('Copie impossible')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Copier la fiche' })).toBeEnabled()
    })

    it('should close with its Close button, and keep the sheet for the next opening', async () => {
        const { user, dialog, open, generate } = setUp()
        await open()
        await generate()

        await user.click(screen.getByRole('button', { name: 'Fermer' }))
        expect(dialog).not.toHaveAttribute('open')

        await open()
        expect(screen.getByText(/DDD modélise le logiciel/)).toBeInTheDocument()
        expect(generateMock).toHaveBeenCalledTimes(1)
    })
})
