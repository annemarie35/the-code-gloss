import { OpenApiSpecificationReader } from '@/src/core/ports/openapi-specification-reader.ts'
import { OpenApiSpecification } from '@/src/core/domain/api-documentation/openapi-specification.ts'

type Deps = { openApiSpecificationReader: OpenApiSpecificationReader }

export const readApiDocumentation =
    ({ openApiSpecificationReader }: Deps) =>
    (): OpenApiSpecification =>
        openApiSpecificationReader.read()
