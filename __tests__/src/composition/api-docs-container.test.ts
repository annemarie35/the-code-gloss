// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { apiDocsContainer } from '@/src/composition/api-docs-container'

describe('apiDocsContainer', () => {
    it('should read the specification of documentation/api/openapi.yaml', () => {
        const specification = apiDocsContainer.readApiDocumentation()

        expect(specification.openapi).toBe('3.1.0')
        expect(specification.paths).toHaveProperty(['/api/gloses'])
    })
})
