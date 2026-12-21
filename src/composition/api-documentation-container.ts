import { readApiDocumentation } from '@/src/core/usecases/api-documentation/read-api-documentation'
import { fileOpenApiSpecificationReader } from '@/src/infrastructure/open-api-file/file-openapi-specification-reader'

export const apiDocumentationContainer = {
    readApiDocumentation: readApiDocumentation({ openApiSpecificationReader: fileOpenApiSpecificationReader() })
}
