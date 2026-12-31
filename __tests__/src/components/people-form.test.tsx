import { describe, it, expect, vi, beforeEach } from 'vitest'
import PeopleForm from '@/src/components/people-form'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toPersonDto } from '@/src/adapters/presenters/person-presenter'
import { aPerson } from '@/__tests__/fakes/in-memory-person-repository'
import { THEMES, themeLabel } from '@/src/core/domain/theme/Theme'

const themesGroup = () => screen.getByRole('group', { name: 'Thèmes' })
const themeBox = (label: string) => screen.getByRole('checkbox', { name: label })
const postedBody = () => JSON.parse(vi.mocked(fetch).mock.calls[0][1]?.body as string)

describe('People Form', () => {
    beforeEach(() => {
        global.fetch = vi.fn().mockResolvedValue({
            ok: true,
            status: 201,
            json: () => Promise.resolve({ person: toPersonDto(aPerson()) })
        })
        cleanup()
    })

    it('should display a title', () => {
        const { getByRole } = render(<PeopleForm />)

        expect(getByRole('heading', { name: /Add a new person/i })).toBeInTheDocument()
    })

    it('should give the form the id that the Add a person button leads to', () => {
        render(<PeopleForm />)

        expect(screen.getByTestId('people-form')).toHaveAttribute('id', 'add-people')
    })

    it('should display all fields', () => {
        const { getByLabelText } = render(<PeopleForm />)

        expect(getByLabelText(/first name/i)).toBeInTheDocument()
        expect(getByLabelText(/last name/i)).toBeInTheDocument()
        expect(getByLabelText(/nickname/i)).toBeInTheDocument()
        expect(getByLabelText(/blog url/i)).toBeInTheDocument()
        expect(getByLabelText(/linkedin url/i)).toBeInTheDocument()
        expect(getByLabelText(/biography/i)).toBeInTheDocument()
        expect(getByLabelText(/year of birth/i)).toBeInTheDocument()
        expect(getByLabelText(/tags/i)).toBeInTheDocument()
    })

    it('should offer every theme as an unchecked box, in a group named Thèmes', () => {
        render(<PeopleForm />)

        const boxes = within(themesGroup()).getAllByRole('checkbox')
        expect(boxes.map((box) => box.getAttribute('value'))).toEqual([...THEMES])
        for (const theme of THEMES) {
            expect(themeBox(themeLabel(theme))).not.toBeChecked()
            expect(themeBox(themeLabel(theme))).toHaveAttribute('name', 'person-themes')
        }
    })

    describe('submit button', () => {
        it('should be disabled when all required fields are empty', () => {
            const { getByRole } = render(<PeopleForm />)

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })

        it('should be disabled when only first name is filled', async () => {
            const { getByRole } = render(<PeopleForm />)

            await userEvent.type(getByRole('textbox', { name: /first name/i }), 'Ada')

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })

        it('should be disabled when only last name is filled', async () => {
            const { getByRole } = render(<PeopleForm />)

            await userEvent.type(getByRole('textbox', { name: /last name/i }), 'Lovelace')

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })

        it('should be disabled when only tags is filled', async () => {
            const { getByRole } = render(<PeopleForm />)

            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'pioneer')

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })

        it('should be enabled when first name, last name and tags are filled', async () => {
            const { getByRole } = render(<PeopleForm />)

            await userEvent.type(getByRole('textbox', { name: /first name/i }), 'Ada')
            await userEvent.type(getByRole('textbox', { name: /last name/i }), 'Lovelace')
            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'pioneer')

            expect(getByRole('button', { name: /ajouter/i })).toBeEnabled()
        })

        it('should be disabled again when first name is cleared', async () => {
            const { getByRole } = render(<PeopleForm />)
            const firstNameInput = getByRole('textbox', { name: /first name/i })

            await userEvent.type(firstNameInput, 'Ada')
            await userEvent.type(getByRole('textbox', { name: /last name/i }), 'Lovelace')
            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'pioneer')
            await userEvent.clear(firstNameInput)

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })

        it('should be disabled again when last name is cleared', async () => {
            const { getByRole } = render(<PeopleForm />)
            const lastNameInput = getByRole('textbox', { name: /last name/i })

            await userEvent.type(getByRole('textbox', { name: /first name/i }), 'Ada')
            await userEvent.type(lastNameInput, 'Lovelace')
            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'pioneer')
            await userEvent.clear(lastNameInput)

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })

        it('should be disabled again when tags is cleared', async () => {
            const { getByRole } = render(<PeopleForm />)
            const tagsInput = getByRole('textbox', { name: /tags/i })

            await userEvent.type(getByRole('textbox', { name: /first name/i }), 'Ada')
            await userEvent.type(getByRole('textbox', { name: /last name/i }), 'Lovelace')
            await userEvent.type(tagsInput, 'pioneer')
            await userEvent.clear(tagsInput)

            expect(getByRole('button', { name: /ajouter/i })).toBeDisabled()
        })
    })

    describe('on submit', () => {
        it('should persist person and display a success message containing the first name', async () => {
            const { getByRole, getByText } = render(<PeopleForm />)

            await userEvent.type(getByRole('textbox', { name: /first name/i }), 'Ada')
            await userEvent.type(getByRole('textbox', { name: /last name/i }), 'Lovelace')
            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'pioneer')

            const user = userEvent.setup()
            await user.click(getByRole('button'))

            expect(getByText('Ada ajouté(e) avec succès')).toBeInTheDocument()

            expect(fetch).toHaveBeenCalledWith(
                '/api/people',
                expect.objectContaining({
                    method: 'POST',
                    mode: 'cors'
                })
            )
        })

        it('should post the checked themes', async () => {
            const { getByRole, findByText } = render(<PeopleForm />)
            await userEvent.type(getByRole('textbox', { name: 'first name' }), 'Ada')
            await userEvent.type(getByRole('textbox', { name: 'last name' }), 'Lovelace')
            await userEvent.type(getByRole('textbox', { name: 'tags' }), 'pioneer')
            await userEvent.click(themeBox('COMPUTER SCIENCE'))
            await userEvent.click(themeBox('SOFTWARE ENGINEERING'))

            await userEvent.click(getByRole('button'))

            expect(await findByText('Ada ajouté(e) avec succès')).toBeInTheDocument()
            expect(postedBody()).toMatchObject({ themes: ['SOFTWARE_ENGINEERING', 'COMPUTER_SCIENCE'] })
        })

        it('should call onSuccess callback after successful submit', async () => {
            const onSuccess = vi.fn()
            const { getByRole } = render(<PeopleForm onSuccess={onSuccess} />)

            await userEvent.type(getByRole('textbox', { name: /first name/i }), 'Ada')
            await userEvent.type(getByRole('textbox', { name: /last name/i }), 'Lovelace')
            await userEvent.type(getByRole('textbox', { name: /tags/i }), 'pioneer')

            const user = userEvent.setup()
            await user.click(getByRole('button'))

            expect(onSuccess).toHaveBeenCalledOnce()
        })

        it('should empty the form after a success, so that a second click adds nobody', async () => {
            const { getByRole, getAllByRole, findByText } = render(<PeopleForm />)
            await userEvent.type(getByRole('textbox', { name: 'first name' }), 'Ada')
            await userEvent.type(getByRole('textbox', { name: 'last name' }), 'Lovelace')
            await userEvent.type(getByRole('textbox', { name: 'biography' }), 'First programmer')
            await userEvent.type(getByRole('spinbutton', { name: 'year of birth' }), '1815')
            await userEvent.type(getByRole('textbox', { name: 'tags' }), 'pioneer')
            await userEvent.click(themeBox('CRAFT'))

            await userEvent.click(getByRole('button'))

            expect(await findByText('Ada ajouté(e) avec succès')).toBeInTheDocument()
            expect(themeBox('CRAFT')).not.toBeChecked()
            for (const field of [...getAllByRole('textbox'), getByRole('spinbutton')]) {
                expect((field as HTMLInputElement).value).toBe('')
            }
            expect(getByRole('button')).toBeDisabled()
        })

        it('should tell why a person is refused and keep every field', async () => {
            const error = "L'année de naissance est invalide"
            global.fetch = vi.fn().mockResolvedValue({
                ok: false,
                status: 400,
                json: () => Promise.resolve({ error, code: 'invalid-person' })
            })
            const onSuccess = vi.fn()
            const { getByRole, findByText } = render(<PeopleForm onSuccess={onSuccess} />)
            const fields: [string, string, string][] = [
                ['textbox', 'first name', 'Ada'],
                ['textbox', 'last name', 'Lovelace'],
                ['textbox', 'nickname', 'ada_codes'],
                ['textbox', 'blog url', 'https://ada.example.com'],
                ['textbox', 'linkedin url', 'https://linkedin.example.com/in/ada'],
                ['textbox', 'biography', 'First programmer'],
                ['spinbutton', 'year of birth', '2999'],
                ['textbox', 'tags', 'pioneer']
            ]
            for (const [role, name, value] of fields) await userEvent.type(getByRole(role, { name }), value)
            await userEvent.click(themeBox('CRAFT'))
            await userEvent.click(themeBox('TEST'))

            await userEvent.click(getByRole('button'))

            expect(await findByText(error)).toBeInTheDocument()
            expect(themeBox('CRAFT')).toBeChecked()
            expect(themeBox('TEST')).toBeChecked()
            expect(themeBox('DDD')).not.toBeChecked()
            expect(onSuccess).not.toHaveBeenCalled()
            for (const [role, name, value] of fields) {
                expect((getByRole(role, { name }) as HTMLInputElement).value).toBe(value)
            }
        })
    })
})
