import { readApiDocumentation } from '@/src/core/usecases/api-docs/read-api-documentation'
import { fileOpenApiSpecificationReader } from '@/src/infrastructure/open-api-file/file-openapi-specification-reader'

export const apiDocsContainer = {
    readApiDocumentation: readApiDocumentation({ openApiSpecificationReader: fileOpenApiSpecificationReader() })
}
