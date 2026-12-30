import Link from 'next/link'
import { useRouter } from 'next/compat/router'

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
    'border-2 border-transparent aria-[current=page]:bg-[#FFE9F3] aria-[current=page]:text-[#A3216B] aria-[current=page]:border-[#A3216B] forced-colors:aria-[current=page]:border-[Highlight]'

const LINK_CLASSES = `flex items-center min-h-11 px-3.5 rounded-full text-[#6E0B5B] transition-colors hover:bg-[#FFFCE8] motion-reduce:transition-none ${CURRENT_CLASSES} ${FOCUS_CLASSES}`

const RSS_CLASSES = `grid place-items-center size-11 rounded-full text-[#6E0B5B] hover:bg-[#FFFCE8] hover:text-[#D33020] ${CURRENT_CLASSES} ${FOCUS_CLASSES}`

const ADD_CLASSES = `flex items-center justify-center min-h-12 px-5 rounded-full bg-[#BF2F81] text-white whitespace-nowrap transition-colors hover:bg-[#6E0B5B] motion-reduce:transition-none ${FOCUS_CLASSES}`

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

    return (
        <nav aria-label="Main" className="flex-1 text-[1.0625rem] leading-tight" data-testid="navbar">
            <div className="flex flex-1 items-center justify-between gap-3">
                <ul className="flex gap-0.5">
                    {LINKS.map(({ href, label }) => (
                        <li key={href}>
                            <Link href={href} aria-current={currentOf(pathname, href)} className={LINK_CLASSES}>
                                {label}
                            </Link>
                        </li>
                    ))}
                </ul>
                <div className="flex items-center gap-1.5">
                    <Link
                        href="/rss"
                        aria-label="RSS feed"
                        aria-current={currentOf(pathname, '/rss')}
                        className={RSS_CLASSES}
                    >
                        <RssIcon />
                    </Link>
                    <Link href="/#add-gloss" className={ADD_CLASSES}>
                        Add a gloss
                    </Link>
                </div>
            </div>
        </nav>
    )
}
