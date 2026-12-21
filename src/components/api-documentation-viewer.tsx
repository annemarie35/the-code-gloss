import { useEffect, useRef } from 'react'
import SwaggerUIBundle from 'swagger-ui-dist/swagger-ui-bundle.js'
import 'swagger-ui-dist/swagger-ui.css'
import { OpenApiSpecification, withServer } from '@/src/infrastructure/open-api-file/openapi-specification.ts'

type ApiDocsViewerProps = {
    spec: OpenApiSpecification
    origin?: string
}

export default function ApiDocsViewer({ spec, origin = window.location.origin }: ApiDocsViewerProps) {
    const container = useRef<HTMLDivElement>(null)
    useEffect(() => {
        if (container.current) SwaggerUIBundle({ domNode: container.current, spec: withServer(spec, origin) })
    }, [spec, origin])
    return <div ref={container} />
}
