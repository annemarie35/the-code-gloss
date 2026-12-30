import Link from 'next/link'
import type { Ref } from 'react'
import { FOCUS_CLASSES } from '@/src/components/navbar'

const ADD_CLASSES = `inline-flex items-center justify-center min-h-12 px-5 rounded-full bg-[#BF2F81] text-white whitespace-nowrap transition-colors hover:bg-[#6E0B5B] motion-reduce:transition-none md:justify-self-end ${FOCUS_CLASSES}`

type ListHeadingProps = {
    title: string
    addHref: string
    addLabel: string
    titleRef?: Ref<HTMLHeadingElement>
}

export function ListHeading({ title, addHref, addLabel, titleRef }: ListHeadingProps) {
    return (
        <div className="mb-8 flex flex-col items-center gap-4 md:grid md:grid-cols-[1fr_auto_1fr]">
            <h1
                ref={titleRef}
                tabIndex={titleRef ? -1 : undefined}
                className="text-3xl font-bold text-center text-gray-800 md:col-start-2"
            >
                {title}
            </h1>
            <Link href={addHref} className={ADD_CLASSES}>
                {addLabel}
            </Link>
        </div>
    )
}
