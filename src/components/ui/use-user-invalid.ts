import { useEffect, type RefObject } from 'react'

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
type FieldState = { edited: boolean; left: boolean; announced: boolean }

export const ANNOUNCE_DELAY_MS = 500

const isWatchedField = (target: EventTarget | null): target is Field =>
    (target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement) &&
    target.dataset.error !== undefined

const linkError = (field: Field, shown: boolean) => {
    const errorId = field.dataset.error
    if (!errorId) return
    const ids = (field.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== errorId)
    if (shown) ids.push(errorId)
    if (ids.length > 0) field.setAttribute('aria-describedby', ids.join(' '))
    else field.removeAttribute('aria-describedby')
}

const spokenText = (node: Element): string => {
    const copy = node.cloneNode(true) as Element
    copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove())
    return (copy.textContent ?? '').replace(/\s+/g, ' ').trim()
}

export const useUserInvalid = (
    formRef: RefObject<HTMLFormElement | null>,
    announcerRef: RefObject<HTMLElement | null>
) => {
    useEffect(() => {
        const form = formRef.current
        if (!form) return
        let states = new WeakMap<Field, FieldState>()
        let timer: ReturnType<typeof setTimeout> | undefined
        let announcedField: Field | null = null

        const stateOf = (field: Field) => {
            const state = states.get(field) ?? { edited: false, left: false, announced: false }
            states.set(field, state)
            return state
        }

        const clearAnnouncement = () => {
            clearTimeout(timer)
            if (announcerRef.current) announcerRef.current.textContent = ''
            announcedField = null
        }

        const announce = (field: Field) => {
            const error = document.getElementById(field.dataset.error ?? '')
            if (!error) return
            const label = field.labels?.[0] ? `${spokenText(field.labels[0])} : ` : ''
            clearAnnouncement()
            announcedField = field
            timer = setTimeout(() => {
                if (announcerRef.current) announcerRef.current.textContent = label + spokenText(error)
            }, ANNOUNCE_DELAY_MS)
        }

        const sync = (field: Field, announceError: boolean) => {
            const state = stateOf(field)
            const invalid = state.edited && state.left && !field.validity.valid
            field.setAttribute('aria-invalid', String(invalid))
            linkError(field, invalid)
            if (invalid) {
                if (announceError && !state.announced) announce(field)
                state.announced = state.announced || announceError
                return
            }
            state.announced = false
            if (announcedField === field) clearAnnouncement()
        }

        const watchedFields = () => [...form.elements].filter(isWatchedField)
        watchedFields().forEach((field) => field.setAttribute('aria-invalid', 'false'))

        const onInput = (event: Event) => {
            if (!isWatchedField(event.target)) return
            stateOf(event.target).edited = true
            if (event.target.getAttribute('aria-invalid') === 'true') sync(event.target, false)
        }
        const onLeave = (event: Event) => {
            if (!isWatchedField(event.target)) return
            const state = stateOf(event.target)
            if (event.type === 'change') state.edited = true
            state.left = true
            sync(event.target, true)
        }
        const onInvalid = (event: Event) => {
            if (!isWatchedField(event.target)) return
            Object.assign(stateOf(event.target), { edited: true, left: true, announced: true })
            sync(event.target, false)
        }
        const onReset = () => {
            setTimeout(() => {
                states = new WeakMap()
                clearAnnouncement()
                watchedFields().forEach((field) => {
                    field.setAttribute('aria-invalid', 'false')
                    linkError(field, false)
                })
            })
        }

        form.addEventListener('input', onInput)
        form.addEventListener('change', onLeave, true)
        form.addEventListener('focusout', onLeave, true)
        form.addEventListener('invalid', onInvalid, true)
        form.addEventListener('reset', onReset, true)
        return () => {
            clearTimeout(timer)
            form.removeEventListener('input', onInput)
            form.removeEventListener('change', onLeave, true)
            form.removeEventListener('focusout', onLeave, true)
            form.removeEventListener('invalid', onInvalid, true)
            form.removeEventListener('reset', onReset, true)
        }
    }, [formRef, announcerRef])
}
