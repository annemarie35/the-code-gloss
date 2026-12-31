'use client'
import { useActionState, useEffect, useRef, type FormEvent } from 'react'
import { addBookAction, INITIAL_BOOK_FORM_STATE } from '@/src/components/book-form-action'
import BookFields from '@/src/components/book-fields'
import { SUBMIT_CLASSES } from '@/src/components/food-form'
import { useUserInvalid } from '@/src/components/ui/use-user-invalid'
import type { BookDto } from '@/src/adapters/presenters/book-presenter'
import type { NewBookRequest } from '@/src/client/api/books-api'

export const ADD_BOOK_ID = 'add-book'
export const COVER_HELP =
    'Optional: the address of a PNG, JPEG, WebP or GIF image of 1 MiB at most, which the site copies'

type BookFormProps = {
    prefill: Partial<NewBookRequest> | null
    onSaved?: (book: BookDto) => void
}

export default function BookForm({ prefill, onSaved }: BookFormProps) {
    const [state, formAction, isPending] = useActionState(addBookAction, INITIAL_BOOK_FORM_STATE)
    const formRef = useRef<HTMLFormElement>(null)
    const titleRef = useRef<HTMLInputElement>(null)
    const announcerRef = useRef<HTMLParagraphElement>(null)
    useUserInvalid(formRef, announcerRef)

    useEffect(() => {
        if (prefill) titleRef.current?.focus()
    }, [])

    useEffect(() => {
        if (state.saved) onSaved?.(state.saved)
    }, [state])

    const ignoreWhileSending = (event: FormEvent<HTMLFormElement>) => {
        if (isPending) event.preventDefault()
    }

    return (
        <form
            ref={formRef}
            action={formAction}
            id={ADD_BOOK_ID}
            aria-labelledby={`${ADD_BOOK_ID}-heading`}
            onSubmit={ignoreWhileSending}
            className="flex flex-col gap-4 rounded-lg shadow-md p-4 bg-white"
        >
            <h3 id={`${ADD_BOOK_ID}-heading`} className="text-lg">
                Book details
            </h3>
            <BookFields
                idPrefix={ADD_BOOK_ID}
                values={state.refused ?? prefill}
                coverHelp={COVER_HELP}
                titleRef={titleRef}
            />
            <div>
                <button type="submit" aria-disabled={isPending} className={SUBMIT_CLASSES}>
                    Add the book
                </button>
            </div>
            {state.error && (
                <p role="alert" className="text-red-700">
                    {state.error}
                </p>
            )}
            <p ref={announcerRef} aria-live="polite" className="sr-only" />
        </form>
    )
}
