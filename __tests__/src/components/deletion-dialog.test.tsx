import { describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DeletionDialog from '@/src/components/deletion-dialog'

const READ_ONLY = 'Le site est en lecture seule pour le moment'
const NAME = 'la citation de Dennis Ritchie'
const FAILURE = "Une erreur est survenue dans la suppression d'une citation"

const renderDeletion = (onConfirm = vi.fn(async (): Promise<string | null> => null), onDeleted = vi.fn()) => {
    render(<DeletionDialog name={NAME} failureMessage={FAILURE} onConfirm={onConfirm} onDeleted={onDeleted} />)
    return { onConfirm, onDeleted }
}

const pendingConfirm = () => {
    let answer: (error: string | null) => void = () => {}
    const onConfirm = vi.fn(() => new Promise<string | null>((resolve) => (answer = resolve)))
    return { onConfirm, answer: (error: string | null) => act(async () => answer(error)) }
}

const open = () => userEvent.click(screen.getByRole('button', { name: `Supprimer ${NAME}` }))
const confirmButton = () => screen.getByRole('button', { name: `Supprimer définitivement ${NAME}` })
const cancelButton = () => screen.getByRole('button', { name: `Annuler la suppression de ${NAME}` })

describe('DeletionDialog', () => {
    it('should keep the confirmation closed until the visitor asks to delete', () => {
        renderDeletion()

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('should open a named and described confirmation without deleting anything', async () => {
        const { onConfirm } = renderDeletion()

        await open()

        const dialog = screen.getByRole('dialog', { name: `Supprimer ${NAME} ?` })
        expect(dialog).toHaveAccessibleDescription('Cette action est définitive.')
        expect(screen.getByRole('heading', { level: 1, name: `Supprimer ${NAME} ?` })).toBeInTheDocument()
        expect(onConfirm).not.toHaveBeenCalled()
    })

    it('should give the safe action the focus when the confirmation opens', async () => {
        renderDeletion()

        await open()

        expect(cancelButton()).toHaveFocus()
        expect(cancelButton()).toHaveTextContent('Annuler')
        expect(confirmButton()).toHaveTextContent('Supprimer définitivement')
    })

    it('should close the confirmation without deleting when the visitor cancels', async () => {
        const { onConfirm } = renderDeletion()
        await open()

        await userEvent.click(cancelButton())

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        expect(onConfirm).not.toHaveBeenCalled()
    })

    it('should delete nothing on a double click on the delete button', async () => {
        const { onConfirm } = renderDeletion()

        await userEvent.dblClick(screen.getByRole('button', { name: `Supprimer ${NAME}` }))

        expect(screen.getByRole('dialog')).toBeInTheDocument()
        expect(onConfirm).not.toHaveBeenCalled()
    })

    it('should ignore the second click of a double click on the confirmation, even once the first one has failed', async () => {
        const onConfirm = vi.fn(async () => READ_ONLY)
        renderDeletion(onConfirm)
        await open()

        await userEvent.dblClick(confirmButton())

        expect(onConfirm).toHaveBeenCalledOnce()
    })

    it('should keep both buttons focusable but inactive while the deletion is sent', async () => {
        const { onConfirm, answer } = pendingConfirm()
        renderDeletion(onConfirm)
        await open()

        await userEvent.click(confirmButton())

        expect(confirmButton()).toHaveAttribute('aria-disabled', 'true')
        expect(cancelButton()).toHaveAttribute('aria-disabled', 'true')
        expect(confirmButton()).toBeEnabled()
        expect(confirmButton()).toHaveFocus()

        await userEvent.click(cancelButton())
        await userEvent.click(confirmButton())

        expect(screen.getByRole('dialog')).toBeInTheDocument()
        expect(onConfirm).toHaveBeenCalledOnce()

        await answer(READ_ONLY)

        expect(confirmButton()).toHaveAttribute('aria-disabled', 'false')
        expect(cancelButton()).toHaveAttribute('aria-disabled', 'false')
    })

    it('should keep the confirmation open and tell why when the deletion fails', async () => {
        const { onDeleted } = renderDeletion(vi.fn(async () => READ_ONLY))
        await open()

        await userEvent.click(confirmButton())

        expect(screen.getByRole('dialog')).toBeInTheDocument()
        expect(screen.getByRole('alert')).toHaveTextContent(READ_ONLY)
        expect(confirmButton()).toHaveFocus()
        expect(onDeleted).not.toHaveBeenCalled()
    })

    it('should open the confirmation again to tell why when the browser closed it during the deletion', async () => {
        const { onConfirm, answer } = pendingConfirm()
        renderDeletion(onConfirm)
        await open()
        await userEvent.click(confirmButton())
        const dialog = screen.getByRole('dialog') as HTMLDialogElement

        act(() => dialog.close())
        await answer(READ_ONLY)

        expect(screen.getByRole('dialog')).toBe(dialog)
        expect(screen.getByRole('alert')).toHaveTextContent(READ_ONLY)
    })

    it('should tell the deletion failed with the given message when it throws', async () => {
        const { onDeleted } = renderDeletion(
            vi.fn(async (): Promise<string | null> => Promise.reject(new Error('bug')))
        )
        await open()

        await userEvent.click(confirmButton())

        expect(screen.getByRole('alert')).toHaveTextContent(FAILURE)
        expect(confirmButton()).toHaveAttribute('aria-disabled', 'false')
        expect(onDeleted).not.toHaveBeenCalled()
    })

    it('should let the visitor cancel once the deletion has thrown', async () => {
        renderDeletion(vi.fn(async (): Promise<string | null> => Promise.reject(new Error('bug'))))
        await open()
        await userEvent.click(confirmButton())

        await userEvent.click(cancelButton())

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('should clear the error when the visitor tries again', async () => {
        const onConfirm = vi.fn<() => Promise<string | null>>().mockResolvedValueOnce(READ_ONLY)
        onConfirm.mockReturnValueOnce(new Promise(() => {}))
        renderDeletion(onConfirm)
        await open()
        await userEvent.click(confirmButton())

        await userEvent.click(confirmButton())

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(onConfirm).toHaveBeenCalledTimes(2)
    })

    it('should clear the error when the confirmation opens again', async () => {
        renderDeletion(vi.fn(async () => READ_ONLY))
        await open()
        await userEvent.click(confirmButton())
        await userEvent.click(cancelButton())

        await open()

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('should close the confirmation and tell the list once the item is deleted', async () => {
        const { onConfirm, onDeleted } = renderDeletion()
        await open()

        await userEvent.click(confirmButton())

        expect(onConfirm).toHaveBeenCalledOnce()
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        expect(onDeleted).toHaveBeenCalledOnce()
    })

    it('should not let Escape close the confirmation while the deletion is sent', async () => {
        const { onConfirm } = pendingConfirm()
        renderDeletion(onConfirm)
        await open()
        await userEvent.click(confirmButton())

        const cancel = new Event('cancel', { cancelable: true })
        screen.getByRole('dialog').dispatchEvent(cancel)

        expect(cancel.defaultPrevented).toBe(true)
    })

    it('should let Escape close the confirmation otherwise', async () => {
        renderDeletion()
        await open()

        const cancel = new Event('cancel', { cancelable: true })
        screen.getByRole('dialog').dispatchEvent(cancel)

        expect(cancel.defaultPrevented).toBe(false)
    })

    it('should speak English when asked', async () => {
        const name = 'the book Domain-Driven Design'
        render(
            <DeletionDialog
                name={name}
                failureMessage="The book could not be deleted"
                onConfirm={vi.fn(async (): Promise<string | null> => null)}
                onDeleted={vi.fn()}
                language="en"
            />
        )

        await userEvent.click(screen.getByRole('button', { name: `Delete ${name}` }))

        const dialog = screen.getByRole('dialog', { name: `Delete ${name}?` })
        expect(dialog).toHaveAccessibleDescription('This cannot be undone.')
        expect(screen.getByRole('button', { name: `Cancel the deletion of ${name}` })).toHaveTextContent('Cancel')
        expect(screen.getByRole('button', { name: `Delete ${name} for good` })).toHaveTextContent('Delete for good')
    })
})
