import { useEffect, useRef } from 'react'
import SwaggerUIBundle from 'swagger-ui-dist/swagger-ui-bundle.js'
import 'swagger-ui-dist/swagger-ui.css'
import { unmountableSwaggerUi } from '@/src/components/unmountable-swagger-ui'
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
        const domNode = document.createElement('div')
        node.append(domNode)
        const { plugin, unmount } = unmountableSwaggerUi()
        SwaggerUIBundle({ domNode, spec: withoutOriginHeader(withServer(spec, origin)), plugins: [plugin] })
        return () => {
            unmount()
            domNode.remove()
        }
    }, [spec, origin])
    return <div ref={container} />
}
