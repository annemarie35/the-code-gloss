import Link from 'next/link'
import { useRouter } from 'next/compat/router'
import { type ReactNode, useEffect, useId, useState } from 'react'

const LINKS = [
    { href: '/about', label: 'About' },
    { href: '/', label: 'Gloses' },
    { href: '/people', label: 'People' },
    { href: '/quotes', label: 'Quotes' },
    { href: '/food', label: 'Food' },
    { href: '/books', label: 'Books' },
    { href: '/tags', label: 'Tags' },
    { href: '/feeds', label: 'Feeds' },
    { href: '/frise', label: 'Timeline' }
]

export const FOCUS_CLASSES = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#6E0B5B]'

const CURRENT_CLASSES =
    'border-2 border-transparent aria-[current=page]:bg-[#FFE9F3] aria-[current=page]:text-[#A3216B] aria-[current=page]:border-[#A3216B] forced-colors:aria-[current=page]:border-[Highlight]'

const LINK_CLASSES = `flex items-center min-h-12 text-xl min-[1320px]:min-h-11 min-[1320px]:text-[1.0625rem] px-3.5 min-[1320px]:px-2.5 rounded-full text-[#6E0B5B] transition-colors hover:bg-[#FFFCE8] motion-reduce:transition-none ${CURRENT_CLASSES} ${FOCUS_CLASSES}`

const ICON_LINK_CLASSES = `group relative grid place-items-center size-11 rounded-full text-[#6E0B5B] hover:bg-[#FFFCE8] hover:text-[#D33020] ${CURRENT_CLASSES} ${FOCUS_CLASSES}`

const TOOLTIP_CLASSES = 'absolute top-full left-0 z-10 pt-2 min-[1320px]:right-0 min-[1320px]:left-auto'

const TOOLTIP_BOX_CLASSES =
    'block whitespace-nowrap rounded-lg bg-[#6E0B5B] px-2.5 py-1 text-sm text-white shadow-md forced-colors:border forced-colors:border-[CanvasText]'

const MENU_BUTTON_CLASSES = `ml-auto grid size-12 place-items-center rounded-full bg-[#FFE9F3] text-[#6E0B5B] cursor-pointer min-[1320px]:hidden ${FOCUS_CLASSES}`

function MenuIcon() {
    return (
        <svg
            width="22"
            height="22"
            viewBox="0 0 22 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <path d="M3 7H19M3 15H19" />
        </svg>
    )
}

function RssIcon() {
    return (
        <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <path d="M4 9.5A6.5 6.5 0 0 1 10.5 16M4 4A12 12 0 0 1 16 16" />
            <circle cx="5" cy="15" r="1" fill="currentColor" />
        </svg>
    )
}

function ApiDocumentationIcon() {
    return (
        <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M7 3.5C5.3 3.5 5 4.3 5 5.5V8C5 9.2 4.5 10 3 10C4.5 10 5 10.8 5 12V14.5C5 15.7 5.3 16.5 7 16.5" />
            <path d="M13 3.5C14.7 3.5 15 4.3 15 5.5V8C15 9.2 15.5 10 17 10C15.5 10 15 10.8 15 12V14.5C15 15.7 14.7 16.5 13 16.5" />
        </svg>
    )
}

const currentOf = (pathname: string | undefined, href: string) => (pathname === href ? 'page' : undefined)

type IconLinkProps = { href: string; label: string; pathname: string | undefined; children: ReactNode }

function IconLink({ href, label, pathname, children }: IconLinkProps) {
    const [hovered, setHovered] = useState(false)
    const [focused, setFocused] = useState(false)
    const [dismissed, setDismissed] = useState(false)
    const interested = hovered || focused

    useEffect(() => {
        if (!interested) {
            setDismissed(false)
            return
        }
        const dismissOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setDismissed(true)
        }
        document.addEventListener('keydown', dismissOnEscape)
        return () => document.removeEventListener('keydown', dismissOnEscape)
    }, [interested])

    return (
        <Link
            href={href}
            aria-label={label}
            aria-current={currentOf(pathname, href)}
            className={ICON_LINK_CLASSES}
            onMouseEnter={() => {
                setHovered(true)
                setDismissed(false)
            }}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => {
                setFocused(true)
                setDismissed(false)
            }}
            onBlur={() => setFocused(false)}
        >
            {children}
            <span
                aria-hidden="true"
                className={`${TOOLTIP_CLASSES} hidden ${dismissed ? '' : 'group-hover:block group-focus-visible:block'}`}
            >
                <span className={TOOLTIP_BOX_CLASSES}>{label}</span>
            </span>
        </Link>
    )
}

export default function Navbar() {
    const pathname = useRouter()?.pathname
    const [open, setOpen] = useState(false)
    const menuId = useId()

    return (
        <>
            <button
                type="button"
                aria-label="Menu"
                aria-expanded={open}
                aria-controls={menuId}
                onClick={() => setOpen((previous) => !previous)}
                className={MENU_BUTTON_CLASSES}
            >
                <MenuIcon />
            </button>
            <nav
                aria-label="Main"
                className="basis-full min-[1320px]:basis-0 min-[1320px]:grow text-[1.0625rem] leading-tight"
                data-testid="navbar"
            >
                <div
                    id={menuId}
                    onClick={() => setOpen(false)}
                    className={`${open ? 'flex' : 'hidden'} flex-col pt-1 pr-2 pb-2.5 min-[1320px]:flex min-[1320px]:flex-row min-[1320px]:items-center min-[1320px]:justify-between min-[1320px]:gap-3 min-[1320px]:p-0`}
                >
                    <ul className="flex flex-col gap-0.5 min-[1320px]:flex-row">
                        {LINKS.map(({ href, label }) => (
                            <li key={href}>
                                <Link href={href} aria-current={currentOf(pathname, href)} className={LINK_CLASSES}>
                                    {label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <div className="mt-3 flex items-center gap-1.5 min-[1320px]:mt-0">
                        <IconLink href="/rss" label="RSS feed" pathname={pathname}>
                            <RssIcon />
                        </IconLink>
                        <IconLink href="/api-documentation" label="Documentation de l'API" pathname={pathname}>
                            <ApiDocumentationIcon />
                        </IconLink>
                    </div>
                </div>
            </nav>
        </>
    )
}
