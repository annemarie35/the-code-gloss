import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TooltipButton } from '@/src/components/ui/tooltip-button'

const TOOLTIP = 'Générer une fiche de révision avec Claude'

const renderButton = (onClick = vi.fn()) => {
    render(
        <>
            <TooltipButton tooltip={TOOLTIP} onClick={onClick}>
                Fiche de révision
            </TooltipButton>
            <button type="button">Ailleurs</button>
        </>
    )
    return {
        onClick,
        button: screen.getByRole('button', { name: 'Fiche de révision' }),
        tooltip: screen.getByRole('tooltip', { hidden: true })
    }
}

describe('TooltipButton', () => {
    it('should be a button named by its visible text and described by its tooltip', () => {
        const { button } = renderButton()

        expect(button).toHaveAttribute('type', 'button')
        expect(button).toHaveAccessibleDescription(TOOLTIP)
        expect(button).not.toHaveAttribute('aria-expanded')
    })

    it('should hide the tooltip until the button is hovered or focused', () => {
        const { tooltip } = renderButton()

        expect(tooltip).toHaveTextContent(TOOLTIP)
        expect(tooltip).not.toBeVisible()
    })

    it('should show the tooltip while the button has the keyboard focus', async () => {
        const user = userEvent.setup()
        const { button, tooltip } = renderButton()

        await user.tab()
        expect(button).toHaveFocus()
        expect(tooltip).toBeVisible()

        await user.tab()
        expect(tooltip).not.toBeVisible()
    })

    it('should show the tooltip while the pointer is over the button or the tooltip itself', async () => {
        const user = userEvent.setup()
        const { button, tooltip } = renderButton()

        await user.hover(button)
        expect(tooltip).toBeVisible()

        await user.hover(tooltip)
        expect(tooltip).toBeVisible()

        await user.hover(screen.getByRole('button', { name: 'Ailleurs' }))
        expect(tooltip).not.toBeVisible()
    })

    it('should close the tooltip with Escape without moving the focus, then show it on the next focus', async () => {
        const user = userEvent.setup()
        const { button, tooltip } = renderButton()

        await user.tab()
        await user.keyboard('{Escape}')
        expect(button).toHaveFocus()
        expect(tooltip).not.toBeVisible()

        await user.tab()
        await user.tab({ shift: true })
        expect(tooltip).toBeVisible()
    })

    it('should close the tooltip with Escape while only hovered, then show it on the next hover', async () => {
        const user = userEvent.setup()
        const { button, tooltip } = renderButton()

        await user.hover(button)
        await user.keyboard('{Escape}')
        expect(tooltip).not.toBeVisible()

        await user.unhover(button)
        await user.hover(button)
        expect(tooltip).toBeVisible()
    })

    it('should run its action on click', async () => {
        const user = userEvent.setup()
        const { button, onClick } = renderButton()

        await user.click(button)

        expect(onClick).toHaveBeenCalledTimes(1)
    })
})
