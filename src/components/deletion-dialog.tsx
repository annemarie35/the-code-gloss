import { useId, useRef, useState, type MouseEvent, type SyntheticEvent } from 'react'

type DeletionDialogProps = {
    name: string
    failureMessage: string
    onConfirm: () => Promise<string | null>
    onDeleted: () => void
    language?: 'fr' | 'en'
}

const TEXTS = {
    fr: {
        open: 'Supprimer',
        openLabel: (name: string) => `Supprimer ${name}`,
        title: (name: string) => `Supprimer ${name} ?`,
        description: 'Cette action est définitive.',
        cancel: 'Annuler',
        cancelLabel: (name: string) => `Annuler la suppression de ${name}`,
        confirm: 'Supprimer définitivement',
        confirmLabel: (name: string) => `Supprimer définitivement ${name}`
    },
    en: {
        open: 'Delete',
        openLabel: (name: string) => `Delete ${name}`,
        title: (name: string) => `Delete ${name}?`,
        description: 'This cannot be undone.',
        cancel: 'Cancel',
        cancelLabel: (name: string) => `Cancel the deletion of ${name}`,
        confirm: 'Delete for good',
        confirmLabel: (name: string) => `Delete ${name} for good`
    }
}

const buttonClassName =
    'min-h-6 min-w-6 px-3 py-1.5 rounded text-sm aria-disabled:opacity-50 aria-disabled:cursor-not-allowed'

export default function DeletionDialog({
    name,
    failureMessage,
    onConfirm,
    onDeleted,
    language = 'fr'
}: DeletionDialogProps) {
    const texts = TEXTS[language]
    const dialogRef = useRef<HTMLDialogElement>(null)
    const cancelRef = useRef<HTMLButtonElement>(null)
    const [sending, setSending] = useState(false)
    const [error, setError] = useState('')
    const titleId = useId()
    const descriptionId = useId()

    const open = () => {
        const dialog = dialogRef.current
        if (!dialog || dialog.open) return
        setError('')
        dialog.showModal()
        cancelRef.current?.focus()
    }

    const cancel = () => {
        if (sending) return
        dialogRef.current?.close()
    }

    const preventCloseWhileSending = (event: SyntheticEvent<HTMLDialogElement>) => {
        if (sending) event.preventDefault()
    }

    const confirm = async (event: MouseEvent<HTMLButtonElement>) => {
        if (sending || event.detail > 1) return
        setError('')
        setSending(true)
        let failure: string | null
        try {
            failure = await onConfirm()
        } catch {
            failure = failureMessage
        } finally {
            setSending(false)
        }
        if (failure) {
            setError(failure)
            const dialog = dialogRef.current
            if (dialog && !dialog.open) dialog.showModal()
            return
        }
        dialogRef.current?.close()
        onDeleted()
    }

    return (
        <>
            <button
                type="button"
                onClick={open}
                aria-label={texts.openLabel(name)}
                className="min-h-6 min-w-6 px-2 text-red-700 text-sm hover:text-red-800"
            >
                {texts.open}
            </button>
            <dialog
                ref={dialogRef}
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                onCancel={preventCloseWhileSending}
                className="m-auto max-w-md rounded-lg p-6 shadow-xl backdrop:bg-[#00000080]"
            >
                <h1 id={titleId} className="text-xl font-semibold mb-2 text-gray-800">
                    {texts.title(name)}
                </h1>
                <p id={descriptionId} className="text-gray-600 mb-4">
                    {texts.description}
                </p>
                {error && (
                    <p role="alert" className="text-red-600 text-sm mb-4">
                        {error}
                    </p>
                )}
                <div className="flex justify-end gap-3">
                    <button
                        ref={cancelRef}
                        type="button"
                        onClick={cancel}
                        aria-disabled={sending}
                        aria-label={texts.cancelLabel(name)}
                        className={`${buttonClassName} bg-gray-100 text-gray-800 hover:bg-gray-200`}
                    >
                        {texts.cancel}
                    </button>
                    <button
                        type="button"
                        onClick={confirm}
                        aria-disabled={sending}
                        aria-label={texts.confirmLabel(name)}
                        className={`${buttonClassName} bg-red-600 text-white hover:bg-red-700`}
                    >
                        {texts.confirm}
                    </button>
                </div>
            </dialog>
        </>
    )
}
