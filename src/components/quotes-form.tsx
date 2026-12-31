'use client'
import { useActionState, useEffect, useRef, useState, type FormEvent } from 'react'
import { addQuoteAction, QuotesFormState } from '@/src/components/quotes-form-action'
import { THEMES, themeLabel } from '@/src/core/domain/theme/Theme'
import { FIELD_CLASSES } from '@/src/components/food-fields'
import { SUBMIT_CLASSES } from '@/src/components/food-form'

const initialState: QuotesFormState = { message: null, error: null, refused: null }

export const ADD_QUOTE_ID = 'add-quote'

const hasRequiredFields = (form: HTMLFormElement | null) =>
    ['quote-text', 'quote-author'].every((name) => {
        const field = form?.elements.namedItem(name)
        return field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement
            ? field.value.trim() !== ''
            : false
    })

export default function QuotesForm({ onSuccess }: { onSuccess?: () => void }) {
    const [state, formAction, isPending] = useActionState(addQuoteAction, initialState)
    const { message, error, refused } = state
    const formRef = useRef<HTMLFormElement>(null)
    const [complete, setComplete] = useState(false)

    useEffect(() => {
        setComplete(hasRequiredFields(formRef.current))
        if (state.message) onSuccess?.()
    }, [state])

    const ignoreWhileSending = (event: FormEvent<HTMLFormElement>) => {
        if (isPending) event.preventDefault()
    }

    return (
        <section className="mt-8">
            <h3
                id={`${ADD_QUOTE_ID}-heading`}
                className="mb-4 border-l-4 border-[#BF2F81] pl-3 text-2xl font-bold text-[#6E0B5B]"
            >
                Add a new quote
            </h3>
            <form
                ref={formRef}
                action={formAction}
                id={ADD_QUOTE_ID}
                aria-labelledby={`${ADD_QUOTE_ID}-heading`}
                onSubmit={ignoreWhileSending}
                onInput={(event) => setComplete(hasRequiredFields(event.currentTarget))}
                data-testid="quotes-form"
                className="flex flex-col gap-4 rounded-lg shadow-md p-4 bg-white"
            >
                <p className="text-sm text-gray-600">
                    Fields marked <span className="font-bold text-[#BF2F81]">*</span> are required
                </p>
                <div className="flex flex-col gap-1">
                    <label htmlFor="quote-text">
                        Text{' '}
                        <span aria-hidden="true" className="font-bold text-[#BF2F81]">
                            *
                        </span>
                    </label>
                    <textarea
                        id="quote-text"
                        name="quote-text"
                        required
                        maxLength={2000}
                        rows={3}
                        placeholder="Talk is cheap. Show me the code."
                        className={FIELD_CLASSES}
                        defaultValue={refused?.text ?? ''}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="quote-author">
                        Author{' '}
                        <span aria-hidden="true" className="font-bold text-[#BF2F81]">
                            *
                        </span>
                    </label>
                    <input
                        type="text"
                        id="quote-author"
                        name="quote-author"
                        required
                        maxLength={200}
                        placeholder="Linus Torvalds"
                        className={FIELD_CLASSES}
                        defaultValue={refused?.author ?? ''}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="quote-source">Source</label>
                    <input
                        type="text"
                        id="quote-source"
                        name="quote-source"
                        maxLength={500}
                        placeholder="Linux-kernel mailing list"
                        className={FIELD_CLASSES}
                        defaultValue={refused?.source ?? ''}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="quote-year">Year</label>
                    <p id="quote-year-help" className="text-sm text-gray-600">
                        Optional, for example 1978
                    </p>
                    <input
                        type="text"
                        id="quote-year"
                        name="quote-year"
                        inputMode="numeric"
                        pattern="\d{1,4}"
                        maxLength={4}
                        placeholder="2000"
                        aria-describedby="quote-year-help"
                        className={FIELD_CLASSES}
                        defaultValue={refused?.year ?? ''}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label htmlFor="quote-tags">Tags</label>
                    <p id="quote-tags-help" className="text-sm text-gray-600">
                        Optional, separated by commas
                    </p>
                    <input
                        type="text"
                        id="quote-tags"
                        name="quote-tags"
                        maxLength={200}
                        placeholder="Code, Communication"
                        aria-describedby="quote-tags-help"
                        className={FIELD_CLASSES}
                        defaultValue={refused?.tags ?? ''}
                    />
                </div>
                <fieldset>
                    <legend>Themes</legend>
                    <div className="flex flex-wrap gap-x-4">
                        {THEMES.map((theme) => (
                            <div key={theme} className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id={`quote-theme-${theme}`}
                                    name="quote-themes"
                                    value={theme}
                                    defaultChecked={refused?.themes.includes(theme) ?? false}
                                    className="size-5 accent-[#C4338E]"
                                />
                                <label htmlFor={`quote-theme-${theme}`} className="flex items-center min-h-11 pe-2">
                                    {themeLabel(theme)}
                                </label>
                            </div>
                        ))}
                    </div>
                </fieldset>
                <div>
                    <button
                        type="submit"
                        disabled={!complete}
                        aria-disabled={isPending}
                        className={`${SUBMIT_CLASSES} disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        Add
                    </button>
                </div>
                {error && (
                    <p role="alert" className="text-red-700">
                        {error}
                    </p>
                )}
                <p role="status">{message}</p>
            </form>
        </section>
    )
}
