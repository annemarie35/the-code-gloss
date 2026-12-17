import { ReactNode, useEffect, useId, useState } from 'react'

type TooltipButtonProps = {
    tooltip: string
    onClick: () => void
    children: ReactNode
    className?: string
}

const buttonClasses =
    'bg-[#C4338E] text-white text-sm px-3 py-1 rounded hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4338E]'

export function TooltipButton({ tooltip, onClick, children, className = '' }: TooltipButtonProps) {
    const tooltipId = useId()
    const [hovered, setHovered] = useState(false)
    const [focused, setFocused] = useState(false)
    const [dismissed, setDismissed] = useState(false)
    const visible = (hovered || focused) && !dismissed

    const startInterest = (setInterest: (value: boolean) => void) => {
        if (!hovered && !focused) setDismissed(false)
        setInterest(true)
    }

    useEffect(() => {
        if (!visible) return
        const dismissOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setDismissed(true)
        }
        document.addEventListener('keydown', dismissOnEscape)
        return () => document.removeEventListener('keydown', dismissOnEscape)
    }, [visible])

    return (
        <span
            className="relative inline-block"
            onMouseEnter={() => startInterest(setHovered)}
            onMouseLeave={() => setHovered(false)}
        >
            <button
                type="button"
                aria-describedby={tooltipId}
                className={`${buttonClasses} ${className}`}
                onClick={onClick}
                onFocus={() => startInterest(setFocused)}
                onBlur={() => setFocused(false)}
            >
                {children}
            </button>
            <span
                id={tooltipId}
                role="tooltip"
                hidden={!visible}
                className="absolute left-1/2 top-full z-10 -translate-x-1/2 pt-1"
            >
                <span className="block w-max max-w-xs rounded bg-gray-800 px-2 py-1 text-xs text-white shadow">
                    {tooltip}
                </span>
            </span>
        </span>
    )
}
