'use client'
import { useActionState, useEffect, useRef, type FormEvent } from 'react'
import { lookUpBook } from '@/src/client/api/books-api'
import { FIELD_CLASSES } from '@/src/components/food-fields'
import { SUBMIT_CLASSES } from '@/src/components/food-form'
import { ISBN_HELP, ISBN_PATTERN } from '@/src/components/book-fields'
import { useUserInvalid } from '@/src/components/ui/use-user-invalid'
import type { BookMetadata } from '@/src/core/domain/book/BookMetadata'

const LOOKUP_ID = 'find-book'

type LookupState = { found: BookMetadata | null; message: string | null; error: string | null }

const INITIAL_LOOKUP_STATE: LookupState = { found: null, message: null, error: null }

const lookUpAction = async (_previous: LookupState, formData: FormData): Promise<LookupState> => {
    const response = await lookUpBook(String(formData.get('isbn') ?? ''))
    if (response.book === null) return { found: null, message: null, error: response.error }
    return {
        found: response.book,
        message: `${response.message}. Review the fields below, then add the book.`,
        error: null
    }
}

export default function BookLookupForm({ onFound }: { onFound: (book: BookMetadata) => void }) {
    const [state, formAction, isPending] = useActionState(lookUpAction, INITIAL_LOOKUP_STATE)
    const formRef = useRef<HTMLFormElement>(null)
    const announcerRef = useRef<HTMLParagraphElement>(null)
    useUserInvalid(formRef, announcerRef)

    useEffect(() => {
        if (state.found) onFound(state.found)
    }, [state])

    const ignoreWhileSending = (event: FormEvent<HTMLFormElement>) => {
        if (isPending) event.preventDefault()
    }

    return (
        <form
            ref={formRef}
            action={formAction}
            aria-labelledby={`${LOOKUP_ID}-heading`}
            onSubmit={ignoreWhileSending}
            className="flex flex-col gap-4 rounded-lg shadow-md p-4 bg-white mb-6"
        >
            <h3 id={`${LOOKUP_ID}-heading`} className="text-lg">
                Find a book by its ISBN
            </h3>
            <div className="flex flex-col gap-1">
                <label htmlFor={`${LOOKUP_ID}-isbn`}>ISBN</label>
                <p id={`${LOOKUP_ID}-isbn-help`} className="text-sm text-gray-600">
                    {ISBN_HELP}. Open Library fills in the form below.
                </p>
                <input
                    type="text"
                    id={`${LOOKUP_ID}-isbn`}
                    name="isbn"
                    required
                    pattern={ISBN_PATTERN}
                    maxLength={17}
                    enterKeyHint="search"
                    aria-describedby={`${LOOKUP_ID}-isbn-help`}
                    data-error={`${LOOKUP_ID}-isbn-error`}
                    className={FIELD_CLASSES}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                />
                <p
                    id={`${LOOKUP_ID}-isbn-error`}
                    className="hidden text-sm text-red-700 peer-aria-[invalid=true]:block"
                >
                    Error: the ISBN has 10 or 13 digits.
                </p>
            </div>
            <div>
                <button type="submit" aria-disabled={isPending} className={SUBMIT_CLASSES}>
                    Look up
                </button>
            </div>
            {state.error && (
                <p role="alert" className="text-red-700">
                    {state.error}
                </p>
            )}
            <p role="status">{state.message}</p>
            <p ref={announcerRef} aria-live="polite" className="sr-only" />
        </form>
    )
}
