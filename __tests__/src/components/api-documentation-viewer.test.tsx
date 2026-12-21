import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import React from 'react'
import ApiDocsViewer from '@/src/components/api-documentation-viewer'
import type { OpenApiSpecification } from '@/src/core/domain/api-documentation/openapi-specification.ts'

const spec: OpenApiSpecification = {
    openapi: '3.1.0',
    info: { title: 'code-gloss', version: '1.0.0' },
    servers: [{ url: 'http://localhost:3000' }, { url: 'https://example.org' }],
    paths: {
        '/api/gloses': { get: { summary: 'Lister les gloses', responses: { '200': { description: 'Les gloses' } } } },
        '/api/people': {
            get: { summary: 'Lister les personnes', responses: { '200': { description: 'Les personnes' } } }
        }
    }
}

const TIMEOUT = { timeout: 8000 }

describe('ApiDocsViewer', () => {
    it('should list the routes of the spec', async () => {
        render(<ApiDocsViewer spec={spec} origin="https://docs.example.net" />)

        expect(await screen.findByText('Lister les gloses', {}, TIMEOUT)).toBeInTheDocument()
        expect(screen.getByText('Lister les personnes')).toBeInTheDocument()
    }, 15000)

    it('should offer the origin of the page as the only server', async () => {
        render(<ApiDocsViewer spec={spec} origin="https://docs.example.net" />)

        const servers = await screen.findByRole('combobox', {}, TIMEOUT)
        expect(
            within(servers)
                .getAllByRole('option')
                .map((option) => option.textContent)
        ).toEqual(['https://docs.example.net'])
    }, 15000)

    it('should use the origin of the window by default', async () => {
        render(<ApiDocsViewer spec={spec} />)

        const servers = await screen.findByRole('combobox', {}, TIMEOUT)
        expect(
            within(servers)
                .getAllByRole('option')
                .map((option) => option.textContent)
        ).toEqual([window.location.origin])
    }, 15000)
})
