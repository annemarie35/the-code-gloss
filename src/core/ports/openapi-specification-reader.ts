import type { OpenApiSpecification } from '@/src/core/domain/api-docs/openapi-specification.ts'

export interface OpenApiSpecificationReader {
    read(): OpenApiSpecification
}
