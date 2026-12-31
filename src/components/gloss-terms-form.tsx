'use client'
import { useActionState, useState } from 'react'
import { THEMES, themeLabel } from '@/src/core/domain/theme/Theme'
import { addGlossTermAction, GlossTermsFormState } from '@/src/components/gloss-terms-form-action'
import { FIELD_CLASSES } from '@/src/components/food-fields'
import { SUBMIT_CLASSES } from '@/src/components/food-form'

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
        <section className="mt-8">
            <h3
                id={`${ADD_GLOSS_ID}-heading`}
                className="mb-4 border-l-4 border-[#BF2F81] pl-3 text-2xl font-bold text-[#6E0B5B]"
            >
                Add a new gloss
            </h3>
            <form
                action={formAction}
                id={ADD_GLOSS_ID}
                aria-labelledby={`${ADD_GLOSS_ID}-heading`}
                data-testid="gloss-terms-form"
                className="flex flex-col gap-4 rounded-lg shadow-md p-4 bg-white"
            >
                <p className="text-sm text-gray-600">
                    Fields marked <span className="font-bold text-[#BF2F81]">*</span> are required
                </p>
                <div className="flex flex-col gap-1">
                    <label htmlFor="glose-title">
                        Title{' '}
                        <span aria-hidden="true" className="font-bold text-[#BF2F81]">
                            *
                        </span>
                    </label>
                    <input
                        type="text"
                        id="glose-title"
                        name="glose-title"
                        placeholder="Event sourcing..."
                        className={FIELD_CLASSES}
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="glose-description">
                        Description{' '}
                        <span aria-hidden="true" className="font-bold text-[#BF2F81]">
                            *
                        </span>
                    </label>
                    <input
                        type="text"
                        id="glose-description"
                        name="glose-description"
                        placeholder="The fundamental idea of Event Sourcing is that..."
                        className={FIELD_CLASSES}
                        required
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="glose-tags">
                        Tags{' '}
                        <span aria-hidden="true" className="font-bold text-[#BF2F81]">
                            *
                        </span>
                    </label>
                    <input
                        type="text"
                        id="glose-tags"
                        name="glose-tags"
                        placeholder="DDD, code..."
                        className={FIELD_CLASSES}
                        required
                        value={tags}
                        onChange={(e) => setTags(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="glose-introduction-year">Introduction year</label>
                    <p id="glose-introduction-year-help" className="text-sm text-gray-600">
                        Optional, for example 1974
                    </p>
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
                        className={FIELD_CLASSES}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="glose-theme">
                        Theme{' '}
                        <span aria-hidden="true" className="font-bold text-[#BF2F81]">
                            *
                        </span>
                    </label>
                    <select
                        id="glose-theme"
                        name="glose-theme"
                        required
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                        className={FIELD_CLASSES}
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
                        className={`${SUBMIT_CLASSES} disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        {' '}
                        {isPending ? 'Loading' : 'Ajouter'}
                    </button>
                </div>
                <div>
                    {error && <p className="text-red-700"> {error}</p>}
                    {message && <div>{message}</div>}
                </div>
            </form>
        </section>
    )
}
