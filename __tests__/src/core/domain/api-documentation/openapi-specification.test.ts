import { describe, expect, it } from 'vitest'
import { withoutOriginHeader, withServer } from '@/src/core/domain/api-documentation/openapi-specification.ts'

describe('withServer', () => {
    const spec = {
        openapi: '3.1.0',
        info: { title: 'code-gloss', version: '1.0.0' },
        servers: [{ url: 'http://localhost:3000' }, { url: 'https://example.org' }],
        paths: {}
    }

    it('should keep the origin of the page as the only server', () => {
        expect(withServer(spec, 'https://docs.example.net').servers).toEqual([{ url: 'https://docs.example.net' }])
    })

    it('should keep the rest of the spec', () => {
        const { servers: _, ...rest } = withServer(spec, 'https://docs.example.net')

        expect(rest).toEqual({ openapi: '3.1.0', info: { title: 'code-gloss', version: '1.0.0' }, paths: {} })
    })

    it('should leave the spec it receives untouched', () => {
        withServer(spec, 'https://docs.example.net')

        expect(spec.servers).toEqual([{ url: 'http://localhost:3000' }, { url: 'https://example.org' }])
    })
})

describe('withoutOriginHeader', () => {
    const originReference = { $ref: '#/components/parameters/Origin' }
    const idReference = { $ref: '#/components/parameters/QueryId' }
    const originHeader = { name: 'origin', in: 'header', required: true }
    const originQuery = { name: 'origin', in: 'query' }

    const specWith = (pathItem: unknown) => ({ openapi: '3.1.0', paths: { '/api/people': pathItem } })

    it('should remove the reference to the Origin header and keep the other parameters', () => {
        const spec = specWith({ delete: { summary: 'Supprimer', parameters: [idReference, originReference] } })

        expect(withoutOriginHeader(spec)).toEqual(
            specWith({ delete: { summary: 'Supprimer', parameters: [idReference] } })
        )
    })

    it('should remove an Origin header written in the operation, not a query parameter of that name', () => {
        const spec = specWith({ post: { parameters: [originHeader, originQuery] } })

        expect(withoutOriginHeader(spec)).toEqual(specWith({ post: { parameters: [originQuery] } }))
    })

    it('should leave an operation without parameters and the rest of the path as they are', () => {
        const spec = specWith({ summary: 'Les personnes', get: { summary: 'Lister' } })

        expect(withoutOriginHeader(spec)).toEqual(spec)
    })

    it('should leave the spec it receives untouched', () => {
        const spec = specWith({ post: { parameters: [originReference] } })

        withoutOriginHeader(spec)

        expect(spec).toEqual(specWith({ post: { parameters: [originReference] } }))
    })
})
