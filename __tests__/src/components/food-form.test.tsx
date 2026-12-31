import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FoodForm from '@/src/components/food-form'
import { toFoodItemDto } from '@/src/adapters/presenters/food-presenter'
import { aFoodItem } from '@/__tests__/fakes/in-memory-food-repository'

const SAVED = toFoodItemDto(aFoodItem({ id: 4, title: 'Is TDD dead?' }))
const titleField = () => screen.getByRole('textbox', { name: 'Title' })
const urlField = () => screen.getByRole('textbox', { name: 'Link' })
const submitButton = () => screen.getByRole('button', { name: 'Add' })

const answer = (status: number, body: unknown) => {
    global.fetch = vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) })
}

const fillRequired = async () => {
    await userEvent.type(titleField(), 'Is TDD dead?')
    await userEvent.type(urlField(), 'https://martinfowler.com/articles/is-tdd-dead/')
}

describe('FoodForm', () => {
    beforeEach(() => {
        answer(201, { message: 'Lien ajouté avec succès', food: SAVED })
    })

    it('should be a form named by its heading, with the id that the Add a link button leads to', () => {
        render(<FoodForm />)

        expect(screen.getByRole('form', { name: 'Add a link' })).toHaveAttribute('id', 'add-food')
        expect(screen.getByRole('heading', { level: 2, name: 'Add a link' })).toBeInTheDocument()
    })

    it('should say that the thumbnail is optional and copied by the site', () => {
        render(<FoodForm />)

        expect(screen.getByRole('textbox', { name: 'Thumbnail address' })).toHaveAccessibleDescription(
            'Optional: the address of a PNG, JPEG, WebP or GIF image of 1 MiB at most, which the site copies'
        )
    })

    describe('submit button', () => {
        it('should be disabled while the form is empty', () => {
            render(<FoodForm />)

            expect(submitButton()).toBeDisabled()
        })

        it('should be disabled when only the title is filled', async () => {
            render(<FoodForm />)

            await userEvent.type(titleField(), 'Is TDD dead?')

            expect(submitButton()).toBeDisabled()
        })

        it('should be disabled when only the link is filled', async () => {
            render(<FoodForm />)

            await userEvent.type(urlField(), 'https://martinfowler.com/articles/is-tdd-dead/')

            expect(submitButton()).toBeDisabled()
        })

        it('should be disabled when the title is made of spaces', async () => {
            render(<FoodForm />)

            await userEvent.type(titleField(), '   ')
            await userEvent.type(urlField(), 'https://martinfowler.com/articles/is-tdd-dead/')

            expect(submitButton()).toBeDisabled()
        })

        it('should be enabled once the title and the link are filled', async () => {
            render(<FoodForm />)

            await fillRequired()

            expect(submitButton()).toBeEnabled()
            expect(submitButton()).toHaveAttribute('aria-disabled', 'false')
        })

        it('should be disabled again when a required field is emptied', async () => {
            render(<FoodForm />)
            await fillRequired()

            await userEvent.clear(titleField())

            expect(submitButton()).toBeDisabled()
        })
    })

    it('should start the checked fields valid', () => {
        render(<FoodForm />)

        expect(titleField()).toHaveAttribute('aria-invalid', 'false')
        expect(urlField()).toHaveAttribute('aria-invalid', 'false')
    })

    it('should flag a link that is no address once the user leaves it', async () => {
        render(<FoodForm />)

        await userEvent.type(urlField(), 'martinfowler.com')
        await userEvent.tab()

        expect(urlField()).toHaveAttribute('aria-invalid', 'true')
        expect(urlField()).toHaveAccessibleDescription(
            'Full address, for example https://martinfowler.com/articles/is-tdd-dead/ Error: the link is required and must start with http:// or https://.'
        )
    })

    it('should post the link, announce it in a status and give it to onSaved', async () => {
        const onSaved = vi.fn()
        render(<FoodForm onSaved={onSaved} />)
        await fillRequired()
        await userEvent.click(screen.getByRole('radio', { name: 'Video' }))
        await userEvent.click(screen.getByRole('checkbox', { name: 'TEST' }))

        await userEvent.click(submitButton())

        expect(await screen.findByRole('status')).toHaveTextContent('Lien « Is TDD dead? » ajouté avec succès')
        expect(onSaved).toHaveBeenCalledExactlyOnceWith(SAVED)
        expect(JSON.parse(vi.mocked(fetch).mock.calls[0][1]?.body as string)).toEqual({
            title: 'Is TDD dead?',
            url: 'https://martinfowler.com/articles/is-tdd-dead/',
            description: null,
            author: null,
            mediaType: 'VIDEO',
            tags: null,
            themes: ['TEST'],
            thumbnailUrl: null
        })
    })

    it('should empty the form after a success', async () => {
        render(<FoodForm />)
        await fillRequired()

        await userEvent.click(submitButton())
        await screen.findByText('Lien « Is TDD dead? » ajouté avec succès')

        expect(titleField()).toHaveValue('')
        expect(urlField()).toHaveValue('')
        expect(submitButton()).toBeDisabled()
    })

    it('should keep the button focusable but inactive while the link is sent, and send it once', async () => {
        let respond: () => void = () => {}
        global.fetch = vi.fn().mockReturnValue(
            new Promise((resolve) => {
                respond = () => resolve({ ok: true, status: 201, json: () => Promise.resolve({ food: SAVED }) })
            })
        )
        render(<FoodForm />)
        await fillRequired()

        await userEvent.click(submitButton())
        expect(submitButton()).toHaveAttribute('aria-disabled', 'true')
        expect(submitButton()).toBeEnabled()
        await userEvent.click(submitButton())
        await act(async () => respond())

        await screen.findByText('Lien « Is TDD dead? » ajouté avec succès')
        expect(fetch).toHaveBeenCalledTimes(1)
    })

    it('should tell in an alert why a link is refused, and keep what was typed', async () => {
        const error = "La miniature n'est pas une image PNG, JPEG, WebP ou GIF"
        answer(400, { error, code: 'invalid-thumbnail' })
        render(<FoodForm />)
        await fillRequired()
        await userEvent.type(screen.getByRole('textbox', { name: 'Thumbnail address' }), 'https://a.test/a.svg')

        await userEvent.click(submitButton())

        expect(await screen.findByRole('alert')).toHaveTextContent(error)
        expect(titleField()).toHaveValue('Is TDD dead?')
        expect(screen.getByRole('textbox', { name: 'Thumbnail address' })).toHaveValue('https://a.test/a.svg')
        expect(submitButton()).toBeEnabled()
    })
})
