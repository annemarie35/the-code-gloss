import { FormEvent, useEffect, useId, useRef, useState } from 'react'
import { generateRevisionSheet } from '@/src/client/api/revision-sheets-api'
import type { RevisionSheetLanguage } from '@/src/core/domain/revision-sheet/revision-sheet-language'
import { TooltipButton } from '@/src/components/ui/tooltip-button'

type RevisionSheetDialogProps = {
    gloseId: number
    gloseTitle: string
}

const LANGUAGES: { value: RevisionSheetLanguage; label: string }[] = [
    { value: 'fr', label: 'Français' },
    { value: 'en', label: 'English' }
]

const COPY_MESSAGE_MS = 2000
const FALLBACK_ERROR = 'Une erreur est survenue en générant la fiche de révision'

const buttonClasses = 'min-h-6 min-w-6 px-3 py-1.5 rounded text-sm aria-disabled:opacity-50 aria-disabled:cursor-wait'

let lastCopyMessage = ''

export default function RevisionSheetDialog({ gloseId, gloseTitle }: RevisionSheetDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const languageRefs = useRef<Partial<Record<RevisionSheetLanguage, HTMLInputElement | null>>>({})
    const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const titleId = useId()
    const languageName = useId()
    const [language, setLanguage] = useState<RevisionSheetLanguage>('fr')
    const [sheet, setSheet] = useState('')
    const [error, setError] = useState('')
    const [status, setStatus] = useState('')
    const [pending, setPending] = useState(false)
    const [copyMessage, setCopyMessage] = useState('')

    useEffect(() => () => clearTimeout(copyTimer.current), [])

    const open = () => {
        const dialog = dialogRef.current
        if (!dialog || dialog.open) return
        dialog.showModal()
        languageRefs.current[language]?.focus()
    }

    const generate = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (pending) return
        setPending(true)
        setError('')
        setSheet('')
        setStatus('Génération de la fiche en cours…')
        try {
            const response = await generateRevisionSheet(gloseId, language)
            if (response.error !== null) {
                setStatus('')
                setError(response.error)
                return
            }
            setSheet(response.revisionSheet)
            setStatus('Fiche générée')
        } catch {
            setStatus('')
            setError(FALLBACK_ERROR)
        } finally {
            setPending(false)
        }
    }

    const reportCopy = (copied: boolean) => {
        clearTimeout(copyTimer.current)
        let message = copied ? 'Copiée' : 'Copie impossible'
        if (message === lastCopyMessage) message += ' '
        lastCopyMessage = message
        setCopyMessage(message)
        copyTimer.current = setTimeout(() => setCopyMessage(''), COPY_MESSAGE_MS)
    }

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(sheet)
            reportCopy(true)
        } catch {
            reportCopy(false)
        }
    }

    return (
        <>
            <TooltipButton tooltip="Générer une fiche de révision avec Claude" onClick={open}>
                Fiche de révision
            </TooltipButton>
            <dialog
                ref={dialogRef}
                aria-labelledby={titleId}
                {...({ closedby: 'any' } as object)}
                className="m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[85vh] overflow-y-auto rounded-lg p-6 shadow-xl backdrop:bg-[#00000080]"
            >
                <h1 id={titleId} className="text-xl font-semibold mb-4 text-gray-800">
                    Fiche de révision : {gloseTitle}
                </h1>

                <form onSubmit={generate} className="flex flex-wrap items-end gap-4 mb-4">
                    <fieldset className="flex gap-4">
                        <legend className="text-sm font-medium text-gray-700 mb-1">Langue de la fiche</legend>
                        {LANGUAGES.map(({ value, label }) => (
                            <label key={value} className="flex items-center gap-1 text-sm">
                                <input
                                    ref={(input) => {
                                        languageRefs.current[value] = input
                                    }}
                                    type="radio"
                                    name={languageName}
                                    value={value}
                                    checked={language === value}
                                    onChange={() => setLanguage(value)}
                                />
                                {label}
                            </label>
                        ))}
                    </fieldset>
                    <button
                        type="submit"
                        aria-disabled={pending}
                        className={`${buttonClasses} bg-[#C4338E] text-white hover:opacity-90`}
                    >
                        {pending ? 'Génération…' : sheet ? 'Régénérer' : 'Générer'}
                    </button>
                </form>

                <p role="status" className="text-sm text-gray-500 mb-2">
                    {status}
                </p>
                {error && (
                    <p role="alert" className="text-red-600 text-sm mb-4">
                        {error}
                    </p>
                )}

                {sheet && (
                    <>
                        <p className="whitespace-pre-wrap text-gray-800 mb-4">{sheet}</p>
                        <span className="inline-flex items-center gap-2">
                            <button
                                type="button"
                                onClick={copy}
                                className={`${buttonClasses} bg-gray-100 text-gray-800 hover:bg-gray-200`}
                            >
                                Copier la fiche
                            </button>
                            <span role="status" className="text-sm text-gray-600">
                                {copyMessage}
                            </span>
                        </span>
                    </>
                )}

                <div className="flex justify-end mt-4">
                    <button
                        type="button"
                        onClick={() => dialogRef.current?.close()}
                        className={`${buttonClasses} bg-gray-100 text-gray-800 hover:bg-gray-200`}
                    >
                        Fermer
                    </button>
                </div>
            </dialog>
        </>
    )
}
