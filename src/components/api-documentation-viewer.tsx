import { useEffect, useRef } from 'react'
import SwaggerUIBundle from 'swagger-ui-dist/swagger-ui-bundle.js'
import 'swagger-ui-dist/swagger-ui.css'
import {
    OpenApiSpecification,
    withoutOriginHeader,
    withServer
} from '@/src/core/domain/api-documentation/openapi-specification.ts'

type ApiDocsViewerProps = {
    spec: OpenApiSpecification
    origin?: string
}

export default function ApiDocsViewer({ spec, origin = window.location.origin }: ApiDocsViewerProps) {
    const container = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const node = container.current
        if (!node) return
        SwaggerUIBundle({ domNode: node, spec: withoutOriginHeader(withServer(spec, origin)) })
        return () => node.replaceChildren()
    }, [spec, origin])
    return <div ref={container} />
}
