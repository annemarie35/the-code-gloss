import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { ListHeading } from '@/src/components/ui/list-heading'

const renderHeading = (titleRef?: React.RefObject<HTMLHeadingElement | null>) =>
    render(<ListHeading title="Quotes (2)" addHref="/quotes#add-quote" addLabel="Add a quote" titleRef={titleRef} />)

const addButton = () => screen.getByRole('link', { name: 'Add a quote' })
const title = () => screen.getByRole('heading', { level: 1, name: 'Quotes (2)' })

describe('ListHeading', () => {
    it('should lead the add button to the form it names', () => {
        renderHeading()

        expect(addButton()).toHaveAttribute('href', '/quotes#add-quote')
    })

    it('should put the button on the line of the title, after it', () => {
        renderHeading()

        expect(addButton().parentElement).toBe(title().parentElement)
        expect(title().compareDocumentPosition(addButton()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('should keep the title in the middle and the button on the right, both centred vertically', () => {
        renderHeading()

        expect(addButton().parentElement).toHaveClass('md:grid', 'md:grid-cols-[1fr_auto_1fr]', 'items-center')
        expect(title()).toHaveClass('md:col-start-2')
        expect(addButton()).toHaveClass('md:justify-self-end')
    })

    it('should size the button to its text, with a target of at least 44 px', () => {
        renderHeading()

        expect(addButton()).toHaveClass('inline-flex', 'min-h-12')
        expect(addButton()).not.toHaveClass('flex-1')
    })

    it('should let the list move the focus to its title', () => {
        const titleRef = createRef<HTMLHeadingElement>()
        renderHeading(titleRef)

        titleRef.current?.focus()

        expect(title()).toHaveFocus()
    })

    it('should leave the title out of the focus order without a ref', () => {
        renderHeading()

        expect(title()).not.toHaveAttribute('tabindex')
    })
})
