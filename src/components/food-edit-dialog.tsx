'use client'
import { useActionState, useEffect, useId, useRef, type FormEvent, type RefObject } from 'react'
import { INITIAL_FOOD_FORM_STATE, updateFoodAction } from '@/src/components/food-form-action'
import FoodFields from '@/src/components/food-fields'
import { SUBMIT_CLASSES } from '@/src/components/food-form'
import { useUserInvalid } from '@/src/components/ui/use-user-invalid'
import type { FoodItemDto } from '@/src/adapters/presenters/food-presenter'
import type { NewFoodRequest } from '@/src/client/api/food-api'

type FoodEditDialogProps = {
    item: FoodItemDto | null
    onClose: () => void
    onSaved: (item: FoodItemDto) => void
}

type EditFormProps = {
    item: FoodItemDto
    headingId: string
    titleRef: RefObject<HTMLInputElement | null>
    pendingRef: RefObject<boolean>
    onSaved: (item: FoodItemDto) => void
    onCancel: () => void
}

const KEEP_THUMBNAIL_HELP =
    'Optional: leave empty to keep the current thumbnail, or the address of a new PNG, JPEG, WebP or GIF image of 1 MiB at most'
const NEW_THUMBNAIL_HELP =
    'Optional: the address of a PNG, JPEG, WebP or GIF image of 1 MiB at most, which the site copies'

const valuesOf = (item: FoodItemDto): NewFoodRequest => ({
    title: item.title,
    url: item.url,
    description: item.description,
    author: item.author,
    mediaType: item.mediaType,
    tags: item.tags,
    themes: item.themes,
    thumbnailUrl: null
})

function EditForm({ item, headingId, titleRef, pendingRef, onSaved, onCancel }: EditFormProps) {
    const [state, formAction, isPending] = useActionState(updateFoodAction, INITIAL_FOOD_FORM_STATE)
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
                Edit the link
            </h1>
            <form
                ref={formRef}
                action={formAction}
                aria-labelledby={headingId}
                onSubmit={ignoreWhileSending}
                className="flex flex-col gap-4"
            >
                <input type="hidden" name="id" value={item.id} />
                <FoodFields
                    idPrefix="edit-food"
                    values={state.refused ?? valuesOf(item)}
                    thumbnailHelp={item.thumbnailUrl ? KEEP_THUMBNAIL_HELP : NEW_THUMBNAIL_HELP}
                    titleRef={titleRef}
                />
                {item.thumbnailUrl && (
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="edit-food-removeThumbnail"
                            name="removeThumbnail"
                            defaultChecked={
                                state.refused !== null &&
                                'removeThumbnail' in state.refused &&
                                state.refused.removeThumbnail
                            }
                            className="size-5 accent-[#C4338E]"
                        />
                        <label htmlFor="edit-food-removeThumbnail" className="flex items-center min-h-11 pe-2">
                            Remove the thumbnail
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

export default function FoodEditDialog({ item, onClose, onSaved }: FoodEditDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const titleRef = useRef<HTMLInputElement>(null)
    const pendingRef = useRef(false)
    const headingId = useId()

    useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog) return
        if (item && !dialog.open) {
            dialog.showModal()
            titleRef.current?.focus()
        }
        if (!item && dialog.open) dialog.close()
    }, [item])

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
            {item && (
                <EditForm
                    key={`${item.id}-${item.updatedAt}`}
                    item={item}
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
