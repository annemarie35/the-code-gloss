import React from 'react'
import type { GetStaticProps } from 'next'
import dynamic from 'next/dynamic'
import Head from 'next/head'
import PageLayout from '@/src/pages/pageLayout'
import { apiDocumentationContainer } from '@/src/composition/api-documentation-container.ts'
import type { OpenApiSpecification } from '@/src/core/domain/api-documentation/openapi-specification.ts'

const ApiDocsViewer = dynamic(() => import('@/src/components/api-documentation-viewer'), {
    ssr: false,
    loading: () => <p>Chargement de la documentation…</p>
})

type ApiDocsProps = { spec: OpenApiSpecification }

export const getStaticProps: GetStaticProps<ApiDocsProps> = () => ({
    props: { spec: apiDocumentationContainer.readApiDocumentation() }
})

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
