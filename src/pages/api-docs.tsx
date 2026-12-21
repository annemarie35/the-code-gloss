import React from 'react'
import type { GetStaticProps } from 'next'
import dynamic from 'next/dynamic'
import Head from 'next/head'
import PageLayout from '@/src/pages/pageLayout'
import { loadOpenApiSpec } from '@/src/helpers/load-openapi-spec'
import type { OpenApiSpec } from '@/src/helpers/openapi-spec'

const ApiDocsViewer = dynamic(() => import('@/src/components/api-docs-viewer'), {
    ssr: false,
    loading: () => <p>Chargement de la documentation…</p>
})

type ApiDocsProps = { spec: OpenApiSpec }

export const getStaticProps: GetStaticProps<ApiDocsProps> = () => ({ props: { spec: loadOpenApiSpec() } })

export default function ApiDocs({ spec }: ApiDocsProps) {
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
