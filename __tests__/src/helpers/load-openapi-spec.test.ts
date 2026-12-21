import { describe, expect, it } from 'vitest'
import { loadOpenApiSpec, parseOpenApiSpec } from '@/src/helpers/load-openapi-spec'

describe('loadOpenApiSpec', () => {
    it('should read documentation/api/openapi.yaml', () => {
        const spec = loadOpenApiSpec()

        expect(spec.openapi).toBe('3.1.0')
        expect(Object.keys(spec.paths)).toEqual(
            expect.arrayContaining(['/api/gloses', '/api/people', '/api/feeds', '/api/ask', '/api/rss'])
        )
    })
})

describe('parseOpenApiSpec', () => {
    it('should parse the YAML it is given', () => {
        const yaml = 'openapi: 3.1.0\ninfo:\n  title: t\n  version: "1"\npaths:\n  /api/x: {}\n'

        expect(parseOpenApiSpec(yaml, 'spec.yaml')).toEqual({
            openapi: '3.1.0',
            info: { title: 't', version: '1' },
            paths: { '/api/x': {} }
        })
    })

    it.each([
        ['a list', '- a\n- list\n'],
        ['a document without paths', 'openapi: 3.1.0\n'],
        ['a document without openapi version', 'paths: {}\n']
    ])('should refuse %s', (_, yaml) => {
        expect(() => parseOpenApiSpec(yaml, 'spec.yaml')).toThrow('spec.yaml is not an OpenAPI document')
    })
})
