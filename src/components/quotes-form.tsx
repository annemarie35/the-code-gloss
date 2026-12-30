'use client'
import { useActionState, useEffect, type FormEvent } from 'react'
import { addQuoteAction, QuotesFormState } from '@/src/components/quotes-form-action'
import { THEMES, themeLabel } from '@/src/core/domain/theme/Theme'

const initialState: QuotesFormState = { message: null, error: null, refused: null }

const fieldClassName = 'py-2 px-3 rounded-sm'

export const ADD_QUOTE_ID = 'add-quote'

export default function QuotesForm({ onSuccess }: { onSuccess?: () => void }) {
    const [state, formAction, isPending] = useActionState(addQuoteAction, initialState)
    const { message, error, refused } = state

    useEffect(() => {
        if (state.message) onSuccess?.()
    }, [state])

    const ignoreWhileSending = (event: FormEvent<HTMLFormElement>) => {
        if (isPending) event.preventDefault()
    }

    return (
        <>
            <h3 className="py-4 text-lg">Add a new quote</h3>
            <form
                action={formAction}
                id={ADD_QUOTE_ID}
                onSubmit={ignoreWhileSending}
                data-testid="quotes-form"
                className="flex flex-col gap-2 py-2 rounded-lg shadow-md p-4 bg-red-100"
            >
                <p className="text-sm text-gray-600">Les champs marqués * sont obligatoires</p>
                <div className="flex flex-col">
                    <label htmlFor="quote-text">
                        Texte <span aria-hidden="true">*</span>
                    </label>
                    <textarea
                        id="quote-text"
                        name="quote-text"
                        required
                        maxLength={2000}
                        rows={3}
                        placeholder="Talk is cheap. Show me the code."
                        className={fieldClassName}
                        defaultValue={refused?.text ?? ''}
                    />
                </div>
                <div className="flex flex-col">
                    <label htmlFor="quote-author">
                        Auteur <span aria-hidden="true">*</span>
                    </label>
                    <input
                        type="text"
                        id="quote-author"
                        name="quote-author"
                        required
                        maxLength={200}
                        placeholder="Linus Torvalds"
                        className={fieldClassName}
                        defaultValue={refused?.author ?? ''}
                    />
                </div>
                <div className="flex flex-col">
                    <label htmlFor="quote-source">Source</label>
                    <input
                        type="text"
                        id="quote-source"
                        name="quote-source"
                        maxLength={500}
                        placeholder="Linux-kernel mailing list"
                        className={fieldClassName}
                        defaultValue={refused?.source ?? ''}
                    />
                </div>
                <div className="flex flex-col">
                    <label htmlFor="quote-year">Année</label>
                    <input
                        type="text"
                        id="quote-year"
                        name="quote-year"
                        inputMode="numeric"
                        pattern="\d{1,4}"
                        maxLength={4}
                        placeholder="2000"
                        aria-describedby="quote-year-help"
                        className={fieldClassName}
                        defaultValue={refused?.year ?? ''}
                    />
                    <p id="quote-year-help" className="text-sm text-gray-600">
                        Facultatif, par exemple 1978
                    </p>
                </div>
                <div className="flex flex-col">
                    <label htmlFor="quote-tags">Tags</label>
                    <input
                        type="text"
                        id="quote-tags"
                        name="quote-tags"
                        maxLength={200}
                        placeholder="Code, Communication"
                        aria-describedby="quote-tags-help"
                        className={fieldClassName}
                        defaultValue={refused?.tags ?? ''}
                    />
                    <p id="quote-tags-help" className="text-sm text-gray-600">
                        Facultatif, séparés par des virgules
                    </p>
                </div>
                <fieldset>
                    <legend>Thèmes</legend>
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
                        aria-disabled={isPending}
                        className="bg-[#C4338E] text-white mt-4 py-2 px-4 rounded aria-disabled:opacity-50 aria-disabled:cursor-not-allowed"
                    >
                        Ajouter
                    </button>
                </div>
                {error && (
                    <p role="alert" className="text-red-700">
                        {error}
                    </p>
                )}
                <p role="status">{message}</p>
            </form>
        </>
    )
}
