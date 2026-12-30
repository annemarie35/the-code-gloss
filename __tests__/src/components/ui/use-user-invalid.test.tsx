import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef } from 'react'
import { ANNOUNCE_DELAY_MS, useUserInvalid } from '@/src/components/ui/use-user-invalid'

function Form() {
    const formRef = useRef<HTMLFormElement>(null)
    const announcerRef = useRef<HTMLParagraphElement>(null)
    useUserInvalid(formRef, announcerRef)
    return (
        <form ref={formRef} onSubmit={(event) => event.preventDefault()}>
            <label htmlFor="title">
                Titre <span aria-hidden="true">*</span>
            </label>
            <input id="title" required data-error="title-error" aria-describedby="title-help" />
            <p id="title-help">300 caractères au plus</p>
            <p id="title-error">Erreur : le titre est obligatoire.</p>
            <label htmlFor="url">Lien</label>
            <input id="url" type="url" data-error="url-error" />
            <p id="url-error">Erreur : le lien doit être une adresse complète.</p>
            <label htmlFor="free">Libre</label>
            <input id="free" />
            <button type="submit">Ajouter</button>
            <button type="reset">Effacer</button>
            <p ref={announcerRef} data-testid="announcer" aria-live="polite" />
        </form>
    )
}

const title = () => screen.getByRole('textbox', { name: 'Titre' })
const url = () => screen.getByRole('textbox', { name: 'Lien' })
const announcer = () => screen.getByTestId('announcer')

describe('useUserInvalid', () => {
    afterEach(() => {
        vi.useRealTimers()
    })

    it('should start every watched field valid, the empty required ones included, and leave the others alone', () => {
        render(<Form />)

        expect(title()).toHaveAttribute('aria-invalid', 'false')
        expect(url()).toHaveAttribute('aria-invalid', 'false')
        expect(screen.getByRole('textbox', { name: 'Libre' })).not.toHaveAttribute('aria-invalid')
        expect(title()).toHaveAccessibleDescription('300 caractères au plus')
    })

    it('should not flag a required field that the user only goes through', async () => {
        render(<Form />)

        await userEvent.click(title())
        await userEvent.tab()

        expect(title()).toHaveAttribute('aria-invalid', 'false')
    })

    it('should flag an edited field once the user leaves it, and describe it with its error', async () => {
        render(<Form />)

        await userEvent.type(url(), 'martinfowler.com')
        expect(url()).toHaveAttribute('aria-invalid', 'false')
        await userEvent.tab()

        expect(url()).toHaveAttribute('aria-invalid', 'true')
        expect(url()).toHaveAccessibleDescription('Erreur : le lien doit être une adresse complète.')
    })

    it('should announce the error a moment after the user leaves the field, with its label', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true })
        render(<Form />)

        await userEvent.type(title(), 'a')
        await userEvent.clear(title())
        await userEvent.tab()
        expect(announcer()).toHaveTextContent('')

        act(() => vi.advanceTimersByTime(ANNOUNCE_DELAY_MS))

        expect(announcer()).toHaveTextContent('Titre : Erreur : le titre est obligatoire.')
    })

    it('should clear the error while the user fixes it, without announcing anything', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true })
        render(<Form />)
        await userEvent.type(url(), 'martinfowler.com')
        await userEvent.tab()
        act(() => vi.advanceTimersByTime(ANNOUNCE_DELAY_MS))

        await userEvent.clear(url())
        await userEvent.type(url(), 'https://martinfowler.com')

        expect(url()).toHaveAttribute('aria-invalid', 'false')
        expect(url()).not.toHaveAttribute('aria-describedby')
        expect(announcer()).toHaveTextContent('')
    })

    it('should keep the help of a field when its error goes away', async () => {
        render(<Form />)
        await userEvent.type(title(), 'a')
        await userEvent.clear(title())
        await userEvent.tab()
        expect(title()).toHaveAccessibleDescription('300 caractères au plus Erreur : le titre est obligatoire.')

        await userEvent.type(title(), 'Is TDD dead?')

        expect(title()).toHaveAccessibleDescription('300 caractères au plus')
    })

    it('should flag the untouched fields of a failed submission, without announcing them', () => {
        vi.useFakeTimers()
        render(<Form />)

        fireEvent.invalid(title())
        act(() => vi.advanceTimersByTime(ANNOUNCE_DELAY_MS))

        expect(title()).toHaveAttribute('aria-invalid', 'true')
        expect(title()).toHaveAccessibleDescription('300 caractères au plus Erreur : le titre est obligatoire.')
        expect(announcer()).toHaveTextContent('')
    })

    it('should not announce the same error twice', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true })
        render(<Form />)
        await userEvent.type(url(), 'x')
        await userEvent.tab()
        act(() => vi.advanceTimersByTime(ANNOUNCE_DELAY_MS))
        announcer().textContent = ''

        await userEvent.click(url())
        await userEvent.tab()
        act(() => vi.advanceTimersByTime(ANNOUNCE_DELAY_MS))

        expect(announcer()).toHaveTextContent('')
    })

    it('should make every field valid again after a reset', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true })
        render(<Form />)
        fireEvent.invalid(title())

        await userEvent.click(screen.getByRole('button', { name: 'Effacer' }))
        act(() => vi.runOnlyPendingTimers())

        expect(title()).toHaveAttribute('aria-invalid', 'false')
        expect(title()).toHaveAccessibleDescription('300 caractères au plus')
    })
})
