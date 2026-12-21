import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import React from 'react'
import type { GetStaticPropsContext } from 'next'
import ApiDocumentation, { getStaticProps } from '@/src/pages/api-documentation.tsx'
import { OpenApiSpecification } from '@/src/core/domain/api-documentation/openapi-specification.ts'

vi.mock('next/head', () => ({ default: ({ children }: React.PropsWithChildren) => <>{children}</> }))

const spec: OpenApiSpecification = {
    openapi: '3.1.0',
    info: { title: 'code-gloss', version: '1.0.0' },
    paths: {
        '/api/gloses': { get: { summary: 'Lister les gloses', responses: { '200': { description: 'Les gloses' } } } }
    }
}

describe('ApiDocs', () => {
    it('should give the spec of documentation/api/openapi.yaml to the page', async () => {
        const result = await getStaticProps({} as GetStaticPropsContext)

        expect(result).toHaveProperty('props.spec.openapi', '3.1.0')
        expect(result).toHaveProperty(['props', 'spec', 'paths', '/api/gloses'])
    })

    it('should be titled API', () => {
        render(<ApiDocumentation spec={spec} />)

        expect(screen.getByRole('heading', { level: 2, name: 'API' })).toBeInTheDocument()
        expect(document.title).toBe('API · The Code Gloss')
    })

    it('should show the routes of the spec in the main landmark', async () => {
        render(<ApiDocumentation spec={spec} />)

        expect(
            await within(screen.getByRole('main')).findByText('Lister les gloses', {}, { timeout: 8000 })
        ).toBeInTheDocument()
    }, 15000)

    it('should have one h1, the title of the spec', async () => {
        render(<ApiDocumentation spec={spec} />)

        await screen.findByText('Lister les gloses', {}, { timeout: 8000 })
        expect(screen.getAllByRole('heading', { level: 1 })).toEqual([
            expect.objectContaining({ textContent: expect.stringContaining('code-gloss') })
        ])
    }, 15000)
})
