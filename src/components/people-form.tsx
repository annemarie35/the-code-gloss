'use client'
import { useActionState, useEffect, useState } from 'react'
import { addPersonAction, PeopleFormState } from '@/src/components/people-form-action'
import { THEMES, themeLabel } from '@/src/core/domain/theme/Theme'
import { FIELD_CLASSES } from '@/src/components/food-fields'
import { SUBMIT_CLASSES } from '@/src/components/food-form'

const initialState: PeopleFormState = { message: null, error: null, refused: null }
export const ADD_PEOPLE_ID = 'add-people'

export default function PeopleForm({ onSuccess }: { onSuccess?: () => void }) {
    const [state, formAction, isPending] = useActionState(addPersonAction, initialState)
    const { message, error, refused } = state

    const [firstName, setFirstName] = useState('')
    const [lastName, setLastName] = useState('')
    const [tags, setTags] = useState('')

    useEffect(() => {
        if (state.message) {
            setFirstName('')
            setLastName('')
            setTags('')
            onSuccess?.()
        }
    }, [state])

    const isFormValid = firstName.trim() !== '' && lastName.trim() !== '' && tags.trim() !== ''

    return (
        <section className="mt-8">
            <h2
                id={`${ADD_PEOPLE_ID}-heading`}
                className="mb-4 border-l-4 border-[#BF2F81] pl-3 text-2xl font-bold text-[#6E0B5B]"
            >
                Add a new person
            </h2>
            <form
                action={formAction}
                id={ADD_PEOPLE_ID}
                aria-labelledby={`${ADD_PEOPLE_ID}-heading`}
                data-testid="people-form"
                className="flex flex-col gap-4 rounded-lg shadow-md p-4 bg-white"
            >
                <p className="text-sm text-gray-600">
                    Fields marked <span className="font-bold text-[#BF2F81]">*</span> are required
                </p>
                <div className="flex flex-col gap-1">
                    <label htmlFor="first-name">
                        First name{' '}
                        <span aria-hidden="true" className="font-bold text-[#BF2F81]">
                            *
                        </span>
                    </label>
                    <input
                        type="text"
                        id="first-name"
                        name="first-name"
                        placeholder="Ada"
                        className={FIELD_CLASSES}
                        aria-label="first name"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="last-name">
                        Last name{' '}
                        <span aria-hidden="true" className="font-bold text-[#BF2F81]">
                            *
                        </span>
                    </label>
                    <input
                        type="text"
                        id="last-name"
                        name="last-name"
                        placeholder="Lovelace"
                        className={FIELD_CLASSES}
                        aria-label="last name"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="nickname">Nickname</label>
                    <input
                        type="text"
                        id="nickname"
                        name="nickname"
                        placeholder="ada_codes"
                        className={FIELD_CLASSES}
                        aria-label="nickname"
                        defaultValue={refused?.nickname ?? ''}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="blog-url">Blog URL</label>
                    <input
                        type="url"
                        id="blog-url"
                        name="blog-url"
                        placeholder="https://myblog.dev"
                        className={FIELD_CLASSES}
                        aria-label="blog url"
                        defaultValue={refused?.blogUrl ?? ''}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="linkedin-url">LinkedIn URL</label>
                    <input
                        type="url"
                        id="linkedin-url"
                        name="linkedin-url"
                        placeholder="https://linkedin.com/in/ada"
                        className={FIELD_CLASSES}
                        aria-label="linkedin url"
                        defaultValue={refused?.linkedinUrl ?? ''}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="biography">Biography</label>
                    <textarea
                        id="biography"
                        name="biography"
                        placeholder="A short biography..."
                        className={FIELD_CLASSES}
                        aria-label="biography"
                        defaultValue={refused?.biography ?? ''}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="year-of-birth">Year of birth</label>
                    <input
                        type="number"
                        id="year-of-birth"
                        name="year-of-birth"
                        placeholder="1815"
                        className={FIELD_CLASSES}
                        aria-label="year of birth"
                        defaultValue={refused?.yearOfBirth ?? ''}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="tags">
                        Tags{' '}
                        <span aria-hidden="true" className="font-bold text-[#BF2F81]">
                            *
                        </span>
                    </label>
                    <input
                        type="text"
                        id="tags"
                        name="tags"
                        placeholder="pioneer, math..."
                        className={FIELD_CLASSES}
                        aria-label="tags"
                        required
                        value={tags}
                        onChange={(e) => setTags(e.target.value)}
                    />
                </div>
                <fieldset>
                    <legend>Thèmes</legend>
                    <div className="flex flex-wrap gap-x-4">
                        {THEMES.map((theme) => (
                            <div key={theme} className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id={`person-theme-${theme}`}
                                    name="person-themes"
                                    value={theme}
                                    defaultChecked={refused?.themes.includes(theme) ?? false}
                                    className="size-5 accent-[#C4338E]"
                                />
                                <label htmlFor={`person-theme-${theme}`} className="flex items-center min-h-11 pe-2">
                                    {themeLabel(theme)}
                                </label>
                            </div>
                        ))}
                    </div>
                </fieldset>
                <div>
                    <button
                        type="submit"
                        disabled={isPending || !isFormValid}
                        className={`${SUBMIT_CLASSES} disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        {isPending ? 'Loading' : 'Ajouter'}
                    </button>
                </div>
                <div>
                    {error && <p className="text-red-700">{error}</p>}
                    {message && <div>{message}</div>}
                </div>
            </form>
        </section>
    )
}
