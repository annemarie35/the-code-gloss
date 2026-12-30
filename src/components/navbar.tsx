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

function RssIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="6.18" cy="17.82" r="2.18" />
            <path d="M4 4.44v2.83c7.03 0 12.73 5.7 12.73 12.73h2.83c0-8.59-6.97-15.56-15.56-15.56zm0 5.66v2.83c3.9 0 7.07 3.17 7.07 7.07h2.83c0-5.47-4.43-9.9-9.9-9.9z" />
        </svg>
    )
}

const LINK_CLASSES =
    'flex items-center rounded-full border-2 border-transparent aria-[current=page]:bg-[#FFE9F3] aria-[current=page]:text-[#A3216B] aria-[current=page]:border-[#A3216B] forced-colors:aria-[current=page]:border-[Highlight]'

const currentOf = (pathname: string | undefined, href: string) => (pathname === href ? 'page' : undefined)

export default function Navbar() {
    const pathname = useRouter()?.pathname

    return (
        <nav aria-label="Main" className="p-4" data-testid="navbar">
            <ul className="flex flex-row gap-4 items-center">
                {LINKS.map(({ href, label }) => (
                    <li key={href}>
                        <Link href={href} aria-current={currentOf(pathname, href)} className={LINK_CLASSES}>
                            {label}
                        </Link>
                    </li>
                ))}
                <li>
                    <Link
                        href="/rss"
                        aria-label="RSS"
                        aria-current={currentOf(pathname, '/rss')}
                        className={LINK_CLASSES}
                    >
                        <RssIcon />
                    </Link>
                </li>
            </ul>
        </nav>
    )
}
