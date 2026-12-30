import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FoodEditDialog from '@/src/components/food-edit-dialog'
import { toFoodItemDto } from '@/src/adapters/presenters/food-presenter'
import { aFoodItem } from '@/__tests__/fakes/in-memory-food-repository'

const ITEM = toFoodItemDto(aFoodItem({ id: 4 }))
const WITH_THUMBNAIL = toFoodItemDto(aFoodItem({ id: 4, hasThumbnail: true }))
const REVISED = { ...ITEM, title: 'TDD is dead. Long live testing.' }

const answer = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) })
}
const dialog = () => screen.getByRole('dialog', { hidden: true }) as HTMLDialogElement
const titleField = () => screen.getByRole('textbox', { name: 'Titre' })

describe('FoodEditDialog', () => {
    beforeEach(() => {
        answer(200, { message: 'Lien modifié avec succès', food: REVISED })
    })

    it('should stay closed without a link', () => {
        render(<FoodEditDialog item={null} onClose={vi.fn()} onSaved={vi.fn()} />)

        expect(dialog().open).toBe(false)
    })

    it('should open as a modal named by its level 1 heading, the title field focused', () => {
        render(<FoodEditDialog item={ITEM} onClose={vi.fn()} onSaved={vi.fn()} />)

        expect(dialog().open).toBe(true)
        expect(screen.getByRole('dialog', { name: 'Modifier le lien' })).toBeInTheDocument()
        expect(screen.getByRole('heading', { level: 1, name: 'Modifier le lien' })).toBeInTheDocument()
        expect(screen.getByRole('form', { name: 'Modifier le lien' })).toBeInTheDocument()
        expect(titleField()).toHaveFocus()
    })

    it('should fill the fields with the link, the thumbnail address empty', () => {
        render(<FoodEditDialog item={WITH_THUMBNAIL} onClose={vi.fn()} onSaved={vi.fn()} />)

        expect(titleField()).toHaveValue('Is TDD dead?')
        expect(screen.getByRole('textbox', { name: 'Lien' })).toHaveValue(ITEM.url)
        expect(screen.getByRole('radio', { name: 'Vidéo' })).toBeChecked()
        expect(screen.getByRole('checkbox', { name: 'TEST' })).toBeChecked()
        expect(screen.getByRole('textbox', { name: 'Adresse de la miniature' })).toHaveValue('')
    })

    it('should explain how to keep the thumbnail, and offer to remove it', () => {
        render(<FoodEditDialog item={WITH_THUMBNAIL} onClose={vi.fn()} onSaved={vi.fn()} />)

        expect(screen.getByRole('textbox', { name: 'Adresse de la miniature' })).toHaveAccessibleDescription(
            /laisser vide pour garder la miniature actuelle/
        )
        expect(screen.getByRole('checkbox', { name: 'Retirer la miniature' })).not.toBeChecked()
    })

    it('should not offer to remove a thumbnail that the link does not have', () => {
        render(<FoodEditDialog item={ITEM} onClose={vi.fn()} onSaved={vi.fn()} />)

        expect(screen.queryByRole('checkbox', { name: 'Retirer la miniature' })).not.toBeInTheDocument()
    })

    it('should put the link with its id and give the revised one', async () => {
        const onSaved = vi.fn()
        render(<FoodEditDialog item={WITH_THUMBNAIL} onClose={vi.fn()} onSaved={onSaved} />)
        await userEvent.clear(titleField())
        await userEvent.type(titleField(), 'TDD is dead. Long live testing.')
        await userEvent.click(screen.getByRole('checkbox', { name: 'Retirer la miniature' }))

        await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

        await vi.waitFor(() => expect(onSaved).toHaveBeenCalledExactlyOnceWith(REVISED))
        const [url, options] = vi.mocked(fetch).mock.calls[0]
        expect(url).toBe('/api/food?id=4')
        expect(options?.method).toBe('PUT')
        expect(JSON.parse(options?.body as string)).toMatchObject({
            title: 'TDD is dead. Long live testing.',
            removeThumbnail: true
        })
    })

    it('should tell in an alert why the update is refused, and stay open', async () => {
        answer(404, { error: 'Lien introuvable : 4', code: 'food-not-found' })
        const onSaved = vi.fn()
        render(<FoodEditDialog item={ITEM} onClose={vi.fn()} onSaved={onSaved} />)

        await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

        expect(await screen.findByRole('alert')).toHaveTextContent('Lien introuvable : 4')
        expect(dialog().open).toBe(true)
        expect(onSaved).not.toHaveBeenCalled()
    })

    it('should keep the removal of the thumbnail checked when the update is refused', async () => {
        answer(502, { error: 'Miniature inaccessible : https://a.test/a.png', code: 'thumbnail-unavailable' })
        render(<FoodEditDialog item={WITH_THUMBNAIL} onClose={vi.fn()} onSaved={vi.fn()} />)
        await userEvent.click(screen.getByRole('checkbox', { name: 'Retirer la miniature' }))

        await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

        expect(await screen.findByRole('alert')).toHaveTextContent('Miniature inaccessible')
        expect(screen.getByRole('checkbox', { name: 'Retirer la miniature' })).toBeChecked()
    })

    it('should leave the removal of the thumbnail unchecked when it was not asked and the update is refused', async () => {
        answer(404, { error: 'Lien introuvable : 4', code: 'food-not-found' })
        render(<FoodEditDialog item={WITH_THUMBNAIL} onClose={vi.fn()} onSaved={vi.fn()} />)

        await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

        expect(await screen.findByRole('alert')).toBeInTheDocument()
        expect(screen.getByRole('checkbox', { name: 'Retirer la miniature' })).not.toBeChecked()
    })

    it('should close without saving on Annuler', async () => {
        const onClose = vi.fn()
        render(<FoodEditDialog item={ITEM} onClose={onClose} onSaved={vi.fn()} />)

        await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))

        expect(dialog().open).toBe(false)
        expect(onClose).toHaveBeenCalledOnce()
        expect(fetch).not.toHaveBeenCalled()
    })

    it('should close when its link goes away', () => {
        const { rerender } = render(<FoodEditDialog item={ITEM} onClose={vi.fn()} onSaved={vi.fn()} />)

        rerender(<FoodEditDialog item={null} onClose={vi.fn()} onSaved={vi.fn()} />)

        expect(dialog().open).toBe(false)
    })

    it('should stay open while the link is sent, Annuler and Escape included', async () => {
        let respond: () => void = () => {}
        global.fetch = vi.fn().mockReturnValue(
            new Promise((resolve) => {
                respond = () => resolve({ ok: true, status: 200, json: () => Promise.resolve({ food: REVISED }) })
            })
        )
        const onSaved = vi.fn()
        render(<FoodEditDialog item={ITEM} onClose={vi.fn()} onSaved={onSaved} />)

        await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
        expect(screen.getByRole('button', { name: 'Annuler' })).toHaveAttribute('aria-disabled', 'true')
        await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
        const escape = new Event('cancel', { cancelable: true })
        fireEvent(dialog(), escape)

        expect(escape.defaultPrevented).toBe(true)
        expect(dialog().open).toBe(true)
        await act(async () => respond())
        await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
    })
})
