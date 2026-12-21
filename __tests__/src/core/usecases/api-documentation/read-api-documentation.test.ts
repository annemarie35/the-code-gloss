import { describe, expect, it } from 'vitest'
import { fakeOpenApiSpecificationReader } from '@/__tests__/fakes/fake-openapi-specification-reader'
import { readApiDocumentation } from '@/src/core/usecases/api-documentation/read-api-documentation'

describe('readApiDocumentation', () => {
    it('should return the specification of the reader', () => {
        const specification = { openapi: '3.1.0', paths: { '/api/gloses': {} } }
        const openApiSpecificationReader = fakeOpenApiSpecificationReader(specification)

        expect(readApiDocumentation({ openApiSpecificationReader })()).toEqual(specification)
    })
})
