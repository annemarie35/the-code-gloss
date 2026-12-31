import { FOCUS_CLASSES } from '@/src/components/navbar'

const REPOSITORY_URL = 'https://github.com/annemarie35/the-code-gloss'

export default function Footer() {
    return (
        <footer className="mx-auto mb-3 flex w-full max-w-[1160px] flex-col items-center gap-x-6 gap-y-1 rounded-[36px] bg-[#FFF9D9] px-6 py-3 text-center shadow-[0_1px_2px_rgba(110,11,91,0.08),0_10px_30px_rgba(110,11,91,0.12)] sm:flex-row sm:justify-center">
            <p>Made with love @2026</p>
            <a
                href={REPOSITORY_URL}
                className={`inline-flex min-h-6 items-center rounded-sm text-[#6E0B5B] underline underline-offset-4 hover:text-[#A3216B] ${FOCUS_CLASSES}`}
            >
                Source code on GitHub
            </a>
        </footer>
    )
}
