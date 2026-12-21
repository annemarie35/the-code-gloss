import { describe, expect, it } from 'vitest'
import { withServer } from '@/src/core/domain/api-documentation/openapi-specification.ts'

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
