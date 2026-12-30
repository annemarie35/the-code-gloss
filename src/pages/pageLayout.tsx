import Footer from '@/src/components/footer'
import Header from '@/src/components/header'
import Head from 'next/head'
import React from 'react'

type MyComponentProps = React.PropsWithChildren<{ title?: string }>

export default function PageLayout({ children, title }: MyComponentProps) {
    return (
        <div className="bg-[#FFFDEA] px-4 pt-3 sm:px-10 min-h-screen flex flex-col">
            <Head>
                <title>{title ? `${title} · The Code Gloss` : 'The Code Gloss'}</title>
            </Head>
            <Header />
            <div className="py-8 px-2 flex-1">{children}</div>
            <Footer />
        </div>
    )
}
