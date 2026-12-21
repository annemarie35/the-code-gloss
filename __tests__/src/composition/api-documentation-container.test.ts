// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { apiDocumentationContainer } from '@/src/composition/api-documentation-container.ts'

describe('apiDocumentationContainer', () => {
    it('should read the specification of documentation/api/openapi.yaml', () => {
        const specification = apiDocumentationContainer.readApiDocumentation()

        expect(specification.openapi).toBe('3.1.0')
        expect(specification.paths).toHaveProperty(['/api/gloses'])
    })
})
