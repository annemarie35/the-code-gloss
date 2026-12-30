'use client'
import { useActionState, useState } from 'react'
import { THEMES, themeLabel } from '@/src/core/domain/theme/Theme'
import { addGlossTermAction, GlossTermsFormState } from '@/src/components/gloss-terms-form-action'

const initialState: GlossTermsFormState = {
    message: '',
    error: ''
}

export const ADD_GLOSS_ID = 'add-gloss'

export default function GlossTermsForm() {
    const [state, formAction, isPending] = useActionState(addGlossTermAction, initialState)
    const { message, error } = state
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [tags, setTags] = useState('')
    const [theme, setTheme] = useState('')
    const [introductionYear, setIntroductionYear] = useState('')

    const isFormValid = title.trim() !== '' && description.trim() !== '' && tags.trim() !== '' && theme !== ''

    return (
        <>
            <h3 className="py-4 text-lg">Add a new gloss</h3>
            <form
                action={formAction}
                id={ADD_GLOSS_ID}
                data-testid="gloss-terms-form"
                className="flex flex-col py-2 rounded-lg shadow-md p-4 bg-red-100"
            >
                <div>
                    <label id="title" htmlFor="glose-title" aria-labelledby="title" className="mr-4">
                        Title
                    </label>
                    <input
                        type="text"
                        name="glose-title"
                        placeholder="Event sourcing..."
                        className="py-2 px-3 rounded-sm"
                        aria-label="title"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                </div>
                <div>
                    <label htmlFor="glose-description" aria-labelledby="description" className="mr-4">
                        Description
                    </label>
                    <input
                        type="text"
                        name="glose-description"
                        placeholder="The fundamental idea of Event Sourcing is that..."
                        className="py-2 px-3 rounded-sm"
                        aria-label="description"
                        required
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                </div>
                <div>
                    <label htmlFor="glose-tags" aria-labelledby="tags" className="mr-4">
                        Tags
                    </label>
                    <input
                        type="text"
                        name="glose-tags"
                        placeholder="DDD, code..."
                        className="py-2 px-3 rounded-sm"
                        aria-label="tags"
                        required
                        value={tags}
                        onChange={(e) => setTags(e.target.value)}
                    />
                </div>
                <div>
                    <label htmlFor="glose-introduction-year" className="mr-4">
                        Introduction year
                    </label>
                    <input
                        type="text"
                        id="glose-introduction-year"
                        name="glose-introduction-year"
                        inputMode="numeric"
                        pattern="\d{1,4}"
                        maxLength={4}
                        placeholder="1974"
                        aria-describedby="glose-introduction-year-help"
                        value={introductionYear}
                        onChange={(e) => setIntroductionYear(e.target.value)}
                        className="py-2 px-3 rounded-sm"
                    />
                    <p id="glose-introduction-year-help" className="text-sm text-gray-600">
                        Facultatif, par exemple 1974
                    </p>
                </div>
                <div>
                    <label htmlFor="glose-theme" className="mr-4">
                        Theme
                    </label>
                    <select
                        id="glose-theme"
                        name="glose-theme"
                        aria-label="theme"
                        required
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                        className="py-2 px-3 rounded-sm"
                    >
                        <option value="">-- Select a theme --</option>
                        {THEMES.map((t) => (
                            <option key={t} value={t}>
                                {themeLabel(t)}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <button
                        type="submit"
                        disabled={isPending || !isFormValid}
                        className="bg-[#C4338E] text-white mt-4 py-2 px-4 rounded content-end disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {' '}
                        {isPending ? 'Loading' : 'Ajouter'}
                    </button>
                </div>
                <div>
                    {error && <p className="text-red-500"> {error}</p>}
                    {message && <div>{message}</div>}
                </div>
            </form>
        </>
    )
}
