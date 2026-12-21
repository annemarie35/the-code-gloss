import { describe, expect, it } from 'vitest'
import { waitFor, within } from '@testing-library/react'
import SwaggerUIBundle from 'swagger-ui-dist/swagger-ui-bundle.js'
import { unmountableSwaggerUi } from '@/src/components/unmountable-swagger-ui'

const spec = {
    openapi: '3.1.0',
    info: { title: 'code-gloss', version: '1.0.0' },
    paths: {
        '/api/gloses': { get: { summary: 'Lister les gloses', responses: { '200': { description: 'Les gloses' } } } }
    }
}

const TIMEOUT = { timeout: 8000 }

describe('unmountableSwaggerUi', () => {
    it('should render Swagger UI, then unmount its whole tree', async () => {
        const domNode = document.createElement('div')
        const { plugin, unmount } = unmountableSwaggerUi()
        SwaggerUIBundle({ domNode, spec, plugins: [plugin] })
        await within(domNode).findByText('Lister les gloses', {}, TIMEOUT)

        unmount()

        await waitFor(() => expect(domNode).toBeEmptyDOMElement(), TIMEOUT)
    }, 15000)

    it('should render nothing when it is unmounted before its first render', async () => {
        const domNode = document.createElement('div')
        const { plugin, unmount } = unmountableSwaggerUi()
        SwaggerUIBundle({ domNode, spec, plugins: [plugin] })

        unmount()

        await new Promise((resolve) => setTimeout(resolve, 500))
        expect(domNode).toBeEmptyDOMElement()
    })
})
