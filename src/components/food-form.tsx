'use client'
import { useActionState, useEffect, useRef, useState, type FormEvent } from 'react'
import { addFoodAction, INITIAL_FOOD_FORM_STATE } from '@/src/components/food-form-action'
import FoodFields from '@/src/components/food-fields'
import { useUserInvalid } from '@/src/components/ui/use-user-invalid'
import type { FoodItemDto } from '@/src/adapters/presenters/food-presenter'

export const ADD_FOOD_ID = 'add-food'
export const SUBMIT_CLASSES =
    'bg-[#C4338E] text-white py-2 px-4 min-h-11 rounded aria-disabled:opacity-50 aria-disabled:cursor-not-allowed'

const hasRequiredFields = (form: HTMLFormElement | null) =>
    ['title', 'url'].every((name) => {
        const field = form?.elements.namedItem(name)
        return field instanceof HTMLInputElement ? field.value.trim() !== '' : false
    })

const THUMBNAIL_HELP = 'Optional: the address of a PNG, JPEG, WebP or GIF image of 1 MiB at most, which the site copies'

export default function FoodForm({ onSaved }: { onSaved?: (item: FoodItemDto) => void }) {
    const [state, formAction, isPending] = useActionState(addFoodAction, INITIAL_FOOD_FORM_STATE)
    const formRef = useRef<HTMLFormElement>(null)
    const announcerRef = useRef<HTMLParagraphElement>(null)
    useUserInvalid(formRef, announcerRef)
    const [complete, setComplete] = useState(false)

    useEffect(() => {
        setComplete(hasRequiredFields(formRef.current))
        if (state.saved) onSaved?.(state.saved)
    }, [state])

    const ignoreWhileSending = (event: FormEvent<HTMLFormElement>) => {
        if (isPending) event.preventDefault()
    }

    return (
        <section className="mt-8">
            <h2
                id={`${ADD_FOOD_ID}-heading`}
                className="mb-4 border-l-4 border-[#BF2F81] pl-3 text-2xl font-bold text-[#6E0B5B]"
            >
                Add a link
            </h2>
            <form
                ref={formRef}
                action={formAction}
                id={ADD_FOOD_ID}
                aria-labelledby={`${ADD_FOOD_ID}-heading`}
                onSubmit={ignoreWhileSending}
                onInput={(event) => setComplete(hasRequiredFields(event.currentTarget))}
                className="flex flex-col gap-4 rounded-lg shadow-md p-4 bg-white"
            >
                <FoodFields idPrefix={ADD_FOOD_ID} values={state.refused} thumbnailHelp={THUMBNAIL_HELP} />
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
                {state.error && (
                    <p role="alert" className="text-red-700">
                        {state.error}
                    </p>
                )}
                <p role="status">{state.message}</p>
                <p ref={announcerRef} aria-live="polite" className="sr-only" />
            </form>
        </section>
    )
}
