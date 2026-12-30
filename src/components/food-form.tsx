'use client'
import { useActionState, useEffect, useRef, type FormEvent } from 'react'
import { addFoodAction, INITIAL_FOOD_FORM_STATE } from '@/src/components/food-form-action'
import FoodFields from '@/src/components/food-fields'
import { useUserInvalid } from '@/src/components/ui/use-user-invalid'
import type { FoodItemDto } from '@/src/adapters/presenters/food-presenter'

export const ADD_FOOD_ID = 'add-food'
export const SUBMIT_CLASSES =
    'bg-[#C4338E] text-white py-2 px-4 min-h-11 rounded aria-disabled:opacity-50 aria-disabled:cursor-not-allowed'

const THUMBNAIL_HELP = "Facultatif : l'adresse d'une image PNG, JPEG, WebP ou GIF de 1 Mio au plus, que le site copie"

export default function FoodForm({ onSaved }: { onSaved?: (item: FoodItemDto) => void }) {
    const [state, formAction, isPending] = useActionState(addFoodAction, INITIAL_FOOD_FORM_STATE)
    const formRef = useRef<HTMLFormElement>(null)
    const announcerRef = useRef<HTMLParagraphElement>(null)
    useUserInvalid(formRef, announcerRef)

    useEffect(() => {
        if (state.saved) onSaved?.(state.saved)
    }, [state])

    const ignoreWhileSending = (event: FormEvent<HTMLFormElement>) => {
        if (isPending) event.preventDefault()
    }

    return (
        <section className="mt-8">
            <h2 id={`${ADD_FOOD_ID}-heading`} className="py-4 text-xl">
                Add a link
            </h2>
            <form
                ref={formRef}
                action={formAction}
                id={ADD_FOOD_ID}
                aria-labelledby={`${ADD_FOOD_ID}-heading`}
                onSubmit={ignoreWhileSending}
                className="flex flex-col gap-4 rounded-lg shadow-md p-4 bg-white"
            >
                <FoodFields idPrefix={ADD_FOOD_ID} values={state.refused} thumbnailHelp={THUMBNAIL_HELP} />
                <div>
                    <button type="submit" aria-disabled={isPending} className={SUBMIT_CLASSES}>
                        Ajouter le lien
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
