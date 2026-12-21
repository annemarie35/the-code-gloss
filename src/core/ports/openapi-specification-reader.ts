import type { OpenApiSpecification } from '@/src/core/domain/api-documentation/openapi-specification.ts'

export interface OpenApiSpecificationReader {
    read(): OpenApiSpecification
}
