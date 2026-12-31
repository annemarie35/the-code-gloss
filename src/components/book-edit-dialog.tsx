'use client'
import { useActionState, useEffect, useId, useRef, type FormEvent, type RefObject } from 'react'
import { INITIAL_BOOK_FORM_STATE, updateBookAction } from '@/src/components/book-form-action'
import BookFields from '@/src/components/book-fields'
import { COVER_HELP } from '@/src/components/book-form'
import { SUBMIT_CLASSES } from '@/src/components/food-form'
import { useUserInvalid } from '@/src/components/ui/use-user-invalid'
import type { BookDto } from '@/src/adapters/presenters/book-presenter'
import type { NewBookRequest } from '@/src/client/api/books-api'

type BookEditDialogProps = {
    book: BookDto | null
    onClose: () => void
    onSaved: (book: BookDto) => void
}

type EditFormProps = {
    book: BookDto
    headingId: string
    titleRef: RefObject<HTMLInputElement | null>
    pendingRef: RefObject<boolean>
    onSaved: (book: BookDto) => void
    onCancel: () => void
}

const KEEP_COVER_HELP =
    'Optional: leave empty to keep the current cover, or the address of a new PNG, JPEG, WebP or GIF image of 1 MiB at most'

const valuesOf = (book: BookDto): NewBookRequest => ({
    isbn: book.isbn,
    title: book.title,
    subtitle: book.subtitle,
    authors: book.authors,
    publisher: book.publisher,
    publishedYear: book.publishedYear,
    pageCount: book.pageCount,
    note: book.note,
    tags: book.tags,
    themes: book.themes,
    coverUrl: null
})

function EditForm({ book, headingId, titleRef, pendingRef, onSaved, onCancel }: EditFormProps) {
    const [state, formAction, isPending] = useActionState(updateBookAction, INITIAL_BOOK_FORM_STATE)
    const formRef = useRef<HTMLFormElement>(null)
    const announcerRef = useRef<HTMLParagraphElement>(null)
    useUserInvalid(formRef, announcerRef)

    useEffect(() => {
        pendingRef.current = isPending
    }, [isPending])

    useEffect(() => {
        if (state.saved) onSaved(state.saved)
    }, [state])

    const ignoreWhileSending = (event: FormEvent<HTMLFormElement>) => {
        if (isPending) event.preventDefault()
    }

    return (
        <>
            <h1 id={headingId} className="text-xl font-semibold mb-4 text-gray-800">
                Edit the book
            </h1>
            <form
                ref={formRef}
                action={formAction}
                aria-labelledby={headingId}
                onSubmit={ignoreWhileSending}
                className="flex flex-col gap-4"
            >
                <input type="hidden" name="id" value={book.id} />
                <BookFields
                    idPrefix="edit-book"
                    values={state.refused ?? valuesOf(book)}
                    coverHelp={book.coverUrl ? KEEP_COVER_HELP : COVER_HELP}
                    titleRef={titleRef}
                />
                {book.coverUrl && (
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="edit-book-removeCover"
                            name="removeCover"
                            defaultChecked={
                                state.refused !== null && 'removeCover' in state.refused && state.refused.removeCover
                            }
                            className="size-5 accent-[#C4338E]"
                        />
                        <label htmlFor="edit-book-removeCover" className="flex items-center min-h-11 pe-2">
                            Remove the cover
                        </label>
                    </div>
                )}
                {state.error && (
                    <p role="alert" className="text-red-700">
                        {state.error}
                    </p>
                )}
                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={() => {
                            if (!isPending) onCancel()
                        }}
                        aria-disabled={isPending}
                        className="min-h-11 px-4 rounded bg-gray-100 text-gray-800 hover:bg-gray-200 aria-disabled:opacity-50 aria-disabled:cursor-not-allowed"
                    >
                        Cancel
                    </button>
                    <button type="submit" aria-disabled={isPending} className={SUBMIT_CLASSES}>
                        Save
                    </button>
                </div>
                <p ref={announcerRef} aria-live="polite" className="sr-only" />
            </form>
        </>
    )
}

export default function BookEditDialog({ book, onClose, onSaved }: BookEditDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const titleRef = useRef<HTMLInputElement>(null)
    const pendingRef = useRef(false)
    const headingId = useId()

    useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog) return
        if (book && !dialog.open) {
            dialog.showModal()
            titleRef.current?.focus()
        }
        if (!book && dialog.open) dialog.close()
    }, [book])

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={headingId}
            onCancel={(event) => {
                if (pendingRef.current) event.preventDefault()
            }}
            onClose={onClose}
            className="m-auto w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg p-6 shadow-xl backdrop:bg-[#00000080]"
        >
            {book && (
                <EditForm
                    key={`${book.id}-${book.updatedAt}`}
                    book={book}
                    headingId={headingId}
                    titleRef={titleRef}
                    pendingRef={pendingRef}
                    onSaved={onSaved}
                    onCancel={() => dialogRef.current?.close()}
                />
            )}
        </dialog>
    )
}
