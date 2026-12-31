import { describe, it, expect, vi, beforeEach } from 'vitest'
import GlossTermsForm from '@/src/components/gloss-terms-form'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { THEMES, themeLabel } from '@/src/core/domain/theme/Theme'

const savedGlose = {
    id: 5,
    title: 'TDD',
    description: 'Created by Kent Beck',
    tags: 'XP',
    themes: ['CRAFT'],
    createdAt: '2026-12-03T10:00:00.000Z',
    introductionYear: null
}

const apiResponse = (status: number, body: unknown) => ({
    ok: status < 400,
    status,
    json: () => Promise.resolve(body)
})

describe('Gloss Form Terms', () => {
    beforeEach(() => {
        global.fetch = vi
            .fn()
            .mockResolvedValue(apiResponse(201, { message: 'Glose ajoutée avec succès', glose: savedGlose }))
        cleanup()
    })

    it('should display a title', () => {
        const { getByRole } = render(<GlossTermsForm />)

        expect(
            getByRole('heading', {
                name: /Add a new gloss/i
            })
        ).toBeInTheDocument()
    })

    it('should be the target of the add button of the navbar', () => {
        render(<GlossTermsForm />)

        expect(screen.getByTestId('gloss-terms-form')).toHaveAttribute('id', 'add-gloss')
    })

    it('should display a add title input', () => {
        const { getByRole } = render(<GlossTermsForm />)

        expect(getByRole('textbox', { name: 'Title' })).toBeInTheDocument()
    })

    it.each([
        ['Title', 'textbox'],
        ['Description', 'textbox'],
        ['Tags', 'textbox'],
        ['Theme', 'combobox']
    ] as const)('should focus the %s field when its label is clicked', async (name, role) => {
        render(<GlossTermsForm />)

        await userEvent.click(screen.getByText(name, { selector: 'label', exact: false }))

        expect(screen.getByRole(role, { name })).toHaveFocus()
    })

    describe('introduction year field', () => {
        it('should be optional, with a numeric keyboard and a help text', () => {
            const { getByRole } = render(<GlossTermsForm />)

            const year = getByRole('textbox', { name: 'Introduction year' })

            expect(year).not.toBeRequired()
            expect(year).toHaveAttribute('inputmode', 'numeric')
            expect(year).toHaveAttribute('maxlength', '4')
            expect(year).toHaveAccessibleDescription('Optional, for example 1974')
        })

        it('should keep the typed year when the glose is refused, so it can be corrected', async () => {
            const refusal = "L'année d'introduction ne peut pas être dans le futur"
            global.fetch = vi.fn().mockResolvedValue(apiResponse(400, { error: refusal, code: 'invalid-glose' }))
            const { getByRole, findByText } = render(<GlossTermsForm />)

            await userEvent.type(getByRole('textbox', { name: /title/i }), 'TDD')
            await userEvent.type(getByRole('textbox', { name: /description/i }), 'Created by Kent Beck')
            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'XP')
            await userEvent.selectOptions(getByRole('combobox', { name: /theme/i }), 'CRAFT')
            await userEvent.type(getByRole('textbox', { name: 'Introduction year' }), '2099')
            await userEvent.click(getByRole('button', { name: /ajouter/i }))

            expect(await findByText(refusal)).toBeInTheDocument()
            expect(getByRole('textbox', { name: 'Introduction year' })).toHaveValue('2099')
        })

        it('should send the typed year with the glose', async () => {
            const { getByRole } = render(<GlossTermsForm />)

            await userEvent.type(getByRole('textbox', { name: /title/i }), 'TDD')
            await userEvent.type(getByRole('textbox', { name: /description/i }), 'Created by Kent Beck')
            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'XP')
            await userEvent.selectOptions(getByRole('combobox', { name: /theme/i }), 'CRAFT')
            await userEvent.type(getByRole('textbox', { name: 'Introduction year' }), '1974')
            await userEvent.click(getByRole('button', { name: /ajouter/i }))

            await vi.waitFor(() => expect(fetch).toHaveBeenCalled())
            const [, init] = vi.mocked(fetch).mock.calls[0]
            expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({ introductionYear: 1974 }))
        })
    })

    describe('theme select', () => {
        it('should display a theme select with all available themes', () => {
            const { getByRole, getAllByRole } = render(<GlossTermsForm />)

            const select = getByRole('combobox', { name: /theme/i })
            expect(select).toBeInTheDocument()

            const options = getAllByRole('option')
            const themeOptions = options.filter((o) => o.getAttribute('value') !== '')
            expect(themeOptions).toHaveLength(THEMES.length)
            THEMES.forEach((theme) => {
                expect(select).toHaveTextContent(themeLabel(theme))
            })
        })

        it('should show SOFTWARE ENGINEERING with a space but submit SOFTWARE_ENGINEERING', () => {
            const { getByRole } = render(<GlossTermsForm />)

            const option = getByRole('option', { name: 'SOFTWARE ENGINEERING' })
            expect(option).toHaveAttribute('value', 'SOFTWARE_ENGINEERING')
        })

        it('should allow selecting a theme', async () => {
            const { getByRole } = render(<GlossTermsForm />)

            const select = getByRole('combobox', { name: /theme/i })
            await userEvent.selectOptions(select, 'CRAFT')

            expect(select).toHaveValue('CRAFT')
        })
    })

    describe('submit button', () => {
        it('should be disabled when all fields are empty', () => {
            const { getByRole } = render(<GlossTermsForm />)

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })

        it('should be disabled when only title is filled', async () => {
            const { getByRole } = render(<GlossTermsForm />)

            await userEvent.type(getByRole('textbox', { name: /title/i }), 'TDD')

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })

        it('should be disabled when only title and description are filled', async () => {
            const { getByRole } = render(<GlossTermsForm />)

            await userEvent.type(getByRole('textbox', { name: /title/i }), 'TDD')
            await userEvent.type(getByRole('textbox', { name: /description/i }), 'Created by Kent Beck')

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })

        it('should be enabled when all fields are filled', async () => {
            const { getByRole } = render(<GlossTermsForm />)

            await userEvent.type(getByRole('textbox', { name: /title/i }), 'TDD')
            await userEvent.type(getByRole('textbox', { name: /description/i }), 'Created by Kent Beck')
            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'XP')
            await userEvent.selectOptions(getByRole('combobox', { name: /theme/i }), 'CRAFT')

            expect(getByRole('button', { name: /ajouter/i })).toBeEnabled()
        })

        it('should be disabled when every text field is filled but no theme is selected', async () => {
            const { getByRole } = render(<GlossTermsForm />)

            await userEvent.type(getByRole('textbox', { name: /title/i }), 'TDD')
            await userEvent.type(getByRole('textbox', { name: /description/i }), 'Created by Kent Beck')
            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'XP')

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })

        it.each(['title', 'description', 'tags'])(
            'should be disabled when %s only contains spaces',
            async (blankField) => {
                const { getByRole } = render(<GlossTermsForm />)
                const values: Record<string, string> = { title: 'TDD', description: 'Created by Kent Beck', tags: 'XP' }
                values[blankField] = '   '

                for (const [field, value] of Object.entries(values)) {
                    await userEvent.type(getByRole('textbox', { name: new RegExp(field, 'i') }), value)
                }
                await userEvent.selectOptions(getByRole('combobox', { name: /theme/i }), 'CRAFT')

                expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
            }
        )

        it('should be disabled again when a field is cleared after being filled', async () => {
            const { getByRole } = render(<GlossTermsForm />)
            const titleInput = getByRole('textbox', { name: /title/i })

            await userEvent.type(titleInput, 'TDD')
            await userEvent.type(getByRole('textbox', { name: /description/i }), 'Created by Kent Beck')
            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'XP')
            await userEvent.selectOptions(getByRole('combobox', { name: /theme/i }), 'CRAFT')
            await userEvent.clear(titleInput)

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })
    })

    describe('on submit', () => {
        async function fillAndSubmit(getByRole: ReturnType<typeof render>['getByRole']) {
            await userEvent.type(getByRole('textbox', { name: /title/i }), 'TDD')
            await userEvent.type(getByRole('textbox', { name: /description/i }), 'Created by Kent Beck')
            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'XP')
            await userEvent.selectOptions(getByRole('combobox', { name: /theme/i }), 'CRAFT')
            await userEvent.click(getByRole('button', { name: /ajouter/i }))
        }

        it('should not display any feedback before submitting', () => {
            const { getByTestId } = render(<GlossTermsForm />)

            expect(getByTestId('gloss-terms-form').lastElementChild).toBeEmptyDOMElement()
        })

        it('should display a loading label while the glose is being saved', async () => {
            let resolveFetch: (value: unknown) => void = () => {}
            global.fetch = vi.fn().mockReturnValue(new Promise((resolve) => (resolveFetch = resolve)))
            const { getByRole, findByRole } = render(<GlossTermsForm />)

            await fillAndSubmit(getByRole)

            expect(await findByRole('button', { name: 'Loading' })).toBeDisabled()

            // Let the pending action settle, otherwise React keeps later actions waiting behind it
            resolveFetch(apiResponse(201, { glose: savedGlose }))
            expect(await findByRole('button', { name: /ajouter/i })).toBeInTheDocument()
        })

        it('should display a generic error message when the glose cannot be saved', async () => {
            global.fetch = vi.fn().mockRejectedValue(new Error('network down'))
            const { getByRole, findByText } = render(<GlossTermsForm />)

            await fillAndSubmit(getByRole)

            expect(await findByText("Une erreur est survenue dans l'ajout d'un nouveau terme")).toBeInTheDocument()
        })

        it('should display the message of the api when the glose is invalid', async () => {
            global.fetch = vi
                .fn()
                .mockResolvedValue(
                    apiResponse(400, { error: 'Le titre ne doit pas dépasser 100 caractères', code: 'invalid-glose' })
                )
            const { getByRole, findByText } = render(<GlossTermsForm />)

            await fillAndSubmit(getByRole)

            expect(await findByText('Le titre ne doit pas dépasser 100 caractères')).toBeInTheDocument()
        })

        it('should persist glose and display a success message on submit containing glose title', async () => {
            const { getByRole, getByText } = render(<GlossTermsForm />)
            const gloseTitleInput = getByRole('textbox', { name: /title/i })
            const gloseDescriptionInput = getByRole('textbox', { name: /description/i })
            const gloseTagsInput = getByRole('textbox', { name: /tags/i })

            await userEvent.type(gloseTitleInput, 'TDD')
            await userEvent.type(gloseDescriptionInput, 'Created by Kent Beck')
            await userEvent.type(gloseTagsInput, 'XP')
            await userEvent.selectOptions(getByRole('combobox', { name: /theme/i }), 'CRAFT')

            const submitButton = getByRole('button')

            const user = userEvent.setup()
            await user.click(submitButton)

            expect(getByText('Nouveau terme TDD ajouté avec succès')).toBeInTheDocument()

            expect(fetch).toHaveBeenCalledWith(
                '/api/gloses',
                expect.objectContaining({
                    method: 'POST',
                    body: '{"title":"TDD","description":"Created by Kent Beck","tags":"XP","themes":["CRAFT"]}'
                })
            )
        })
    })
})
