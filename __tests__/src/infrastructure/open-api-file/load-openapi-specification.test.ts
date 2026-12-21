import { describe, expect, it } from 'vitest'
import {
    loadOpenapiSpecification,
    parseOpenApiSpecification
} from '@/src/infrastructure/open-api-file/load-openapi-specification.ts'

describe('loadOpenapiSpecification', () => {
    it('should read documentation/api/openapi.yaml', () => {
        const spec = loadOpenapiSpecification()

        expect(spec.openapi).toBe('3.1.0')
        expect(Object.keys(spec.paths)).toEqual(
            expect.arrayContaining(['/api/gloses', '/api/people', '/api/feeds', '/api/ask', '/api/rss'])
        )
    })
})

describe('parseOpenApiSpecification', () => {
    it('should parse the YAML it is given', () => {
        const yaml = 'openapi: 3.1.0\ninfo:\n  title: t\n  version: "1"\npaths:\n  /api/x: {}\n'

        expect(parseOpenApiSpecification(yaml, 'spec.yaml')).toEqual({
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
        expect(() => parseOpenApiSpecification(yaml, 'spec.yaml')).toThrow('spec.yaml is not an OpenAPI document')
    })
})
