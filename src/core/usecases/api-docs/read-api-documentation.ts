import type { OpenApiSpecification } from '@/src/core/domain/api-docs/openapi-specification.ts'
import type { OpenApiSpecificationReader } from '@/src/core/ports/openapi-specification-reader'

type Deps = { openApiSpecificationReader: OpenApiSpecificationReader }

export const readApiDocumentation =
    ({ openApiSpecificationReader }: Deps) =>
    (): OpenApiSpecification =>
        openApiSpecificationReader.read()
