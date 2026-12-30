import Link from 'next/link'
import { useRouter } from 'next/compat/router'
import { useId, useState } from 'react'
import { ADD_GLOSS_ID } from '@/src/components/gloss-terms-form'

const LINKS = [
    { href: '/about', label: 'About' },
    { href: '/', label: 'Gloses' },
    { href: '/people', label: 'People' },
    { href: '/quotes', label: 'Quotes' },
    { href: '/tags', label: 'Tags' },
    { href: '/feeds', label: 'Feeds' },
    { href: '/frise', label: 'Timeline' }
]

const FOCUS_CLASSES = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#6E0B5B]'

const CURRENT_CLASSES =
    'border-2 border-transparent aria-[current=page]:bg-[#FFE9F3] aria-[current=page]:text-[#A3216B] aria-[current=page]:border-[#A3216B] forced-colors:border-[Canvas] forced-colors:aria-[current=page]:border-[Highlight]'

const LINK_CLASSES = `flex items-center min-h-12 text-xl min-[1140px]:min-h-11 min-[1140px]:text-[1.0625rem] px-3.5 rounded-full text-[#6E0B5B] transition-colors hover:bg-[#FFFCE8] motion-reduce:transition-none ${CURRENT_CLASSES} ${FOCUS_CLASSES}`

const RSS_CLASSES = `grid place-items-center size-11 rounded-full text-[#6E0B5B] hover:bg-[#FFFCE8] hover:text-[#D33020] ${CURRENT_CLASSES} ${FOCUS_CLASSES}`

const ADD_CLASSES = `flex flex-1 min-[1140px]:flex-none items-center justify-center min-h-12 px-5 rounded-full border-2 border-transparent bg-[#BF2F81] text-white whitespace-nowrap transition-colors hover:bg-[#6E0B5B] motion-reduce:transition-none ${FOCUS_CLASSES}`

const MENU_BUTTON_CLASSES = `ml-auto grid size-12 place-items-center rounded-full bg-[#FFE9F3] text-[#6E0B5B] cursor-pointer min-[1140px]:hidden ${FOCUS_CLASSES}`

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

const currentOf = (pathname: string | undefined, href: string) => (pathname === href ? 'page' : undefined)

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
                className="basis-full min-[1140px]:basis-0 min-[1140px]:grow text-[1.0625rem] leading-tight"
                data-testid="navbar"
            >
                <div
                    id={menuId}
                    onClick={() => setOpen(false)}
                    className={`${open ? 'flex' : 'hidden'} flex-col pt-1 pr-2 pb-2.5 min-[1140px]:flex min-[1140px]:flex-row min-[1140px]:items-center min-[1140px]:justify-between min-[1140px]:gap-3 min-[1140px]:p-0`}
                >
                    <ul className="flex flex-col gap-0.5 min-[1140px]:flex-row">
                        {LINKS.map(({ href, label }) => (
                            <li key={href}>
                                <Link href={href} aria-current={currentOf(pathname, href)} className={LINK_CLASSES}>
                                    {label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <div className="mt-3 flex items-center gap-1.5 min-[1140px]:mt-0">
                        <Link
                            href="/rss"
                            aria-label="RSS feed"
                            aria-current={currentOf(pathname, '/rss')}
                            className={RSS_CLASSES}
                        >
                            <RssIcon />
                        </Link>
                        <Link href={`/#${ADD_GLOSS_ID}`} className={ADD_CLASSES}>
                            Add a gloss
                        </Link>
                    </div>
                </div>
            </nav>
        </>
    )
}
