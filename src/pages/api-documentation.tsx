import React from 'react'
import type { GetStaticProps } from 'next'
import dynamic from 'next/dynamic'
import Head from 'next/head'
import PageLayout from '@/src/pages/pageLayout'
import { loadOpenapiSpecification } from '@/src/infrastructure/open-api-file/load-openapi-specification.ts'
import type { OpenApiSpecification } from '@/src/infrastructure/open-api-file/openapi-specification.ts'

const ApiDocsViewer = dynamic(() => import('@/src/components/api-documentation-viewer'), {
    ssr: false,
    loading: () => <p>Chargement de la documentation…</p>
})

type ApiDocsProps = { spec: OpenApiSpecification }

export const getStaticProps: GetStaticProps<ApiDocsProps> = () => ({ props: { spec: loadOpenapiSpecification() } })

export default function ApiDocumentation({ spec }: ApiDocsProps) {
    return (
        <PageLayout title="API">
            <Head>
                <title>API · The Code Gloss</title>
            </Head>
            <main>
                <ApiDocsViewer spec={spec} />
            </main>
        </PageLayout>
    )
}
