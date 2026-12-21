import SwaggerUI from 'swagger-ui-react'
import 'swagger-ui-react/swagger-ui.css'
import { OpenApiSpec, withServer } from '@/src/helpers/openapi-spec'

type ApiDocsViewerProps = {
    spec: OpenApiSpec
    origin?: string
}

export default function ApiDocsViewer({ spec, origin = window.location.origin }: ApiDocsViewerProps) {
    return <SwaggerUI spec={withServer(spec, origin)} />
}
