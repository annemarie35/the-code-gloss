import type { OpenApiSpecification } from '@/src/core/domain/api-documentation/openapi-specification.ts'
import type { OpenApiSpecificationReader } from '@/src/core/ports/openapi-specification-reader'

export const fakeOpenApiSpecificationReader = (specification: OpenApiSpecification): OpenApiSpecificationReader => ({
    read: () => specification
})
