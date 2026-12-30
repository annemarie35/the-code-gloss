import Footer from '@/src/components/footer'
import Header from '@/src/components/header'
import Image from 'next/image'
import React from 'react'

type MyComponentProps = React.PropsWithChildren<{ title?: string }>

export default function PageLayout({ children, ...props }: MyComponentProps) {
    const { title } = props
    return (
        <div className="bg-[#FFFDEA] px-10 min-h-screen flex flex-col">
            <div className="pb-4 flex items-center gap-4">
                <Image src="/images/code-gloss-fairy.svg" alt="" width={140} height={120} unoptimized loading="eager" />
                <div>
                    <p className="text-[#EB6393] text-4xl ml-3">The</p>
                    <p className="text-[#C4338E] text-4xl ml-10">Code</p>
                    <p className="text-[#D53815] text-4xl">Gloss</p>
                </div>
            </div>
            <Header title={title ?? ''} />
            <div className="py-8 px-2 flex-1">{children}</div>
            <Footer />
        </div>
    )
}
