import Image from 'next/image'
import Link from 'next/link'
import Navbar from '@/src/components/navbar'

export default function Header() {
    return (
        <header className="sticky top-3 z-10 mx-auto flex w-full max-w-[1240px] flex-wrap items-center gap-x-4 rounded-[36px] bg-white py-2 pr-2.5 pl-4.5 shadow-[0_1px_2px_rgba(110,11,91,0.08),0_10px_30px_rgba(110,11,91,0.12)]">
            <Link
                href="/"
                aria-label="The Code Gloss, home"
                className="flex items-center gap-2.5 rounded-full text-2xl whitespace-nowrap focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#6E0B5B]"
            >
                <Image
                    src="/images/code-gloss-fairy.svg"
                    alt=""
                    width={102}
                    height={87}
                    unoptimized
                    loading="eager"
                    className="h-auto w-[62px] max-[359px]:hidden sm:w-[102px]"
                />
                <span className="flex flex-col">
                    <span className="leading-7">
                        <span className="text-[#EB5988]">The</span> <span className="text-[#BF2F81]">Code</span>{' '}
                        <span className="text-[#D33020]">Gloss</span>
                    </span>
                    <span className="hidden sm:block text-[1rem] leading-tight italic tracking-wide text-[#A3216B]">
                        <span aria-hidden="true">✨</span> Make your code knowledge shine{' '}
                        <span aria-hidden="true">✨</span>
                    </span>
                </span>
            </Link>
            <Navbar />
        </header>
    )
}
