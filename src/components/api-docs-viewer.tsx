import { useEffect, useRef } from 'react'
import SwaggerUIBundle from 'swagger-ui-dist/swagger-ui-bundle.js'
import 'swagger-ui-dist/swagger-ui.css'
import { OpenApiSpec, withServer } from '@/src/infrastructure/open-api-file/openapi-spec.ts'

type ApiDocsViewerProps = {
    spec: OpenApiSpec
    origin?: string
}

export default function ApiDocsViewer({ spec, origin = window.location.origin }: ApiDocsViewerProps) {
    const container = useRef<HTMLDivElement>(null)
    useEffect(() => {
        if (container.current) SwaggerUIBundle({ domNode: container.current, spec: withServer(spec, origin) })
    }, [spec, origin])
    return <div ref={container} />
}
