import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadOpenApiSpec } from '@/src/helpers/load-openapi-spec'

const writeSpec = (content: string) => {
    const path = join(mkdtempSync(join(tmpdir(), 'openapi-')), 'openapi.yaml')
    writeFileSync(path, content)
    return path
}

describe('loadOpenApiSpec', () => {
    it('should read documentation/api/openapi.yaml by default', () => {
        const spec = loadOpenApiSpec()

        expect(spec.openapi).toBe('3.1.0')
        expect(Object.keys(spec.paths)).toEqual(
            expect.arrayContaining(['/api/gloses', '/api/people', '/api/feeds', '/api/ask', '/api/rss'])
        )
    })

    it('should parse the YAML of the file it is given', () => {
        const path = writeSpec('openapi: 3.1.0\ninfo:\n  title: t\n  version: "1"\npaths:\n  /api/x: {}\n')

        expect(loadOpenApiSpec(path)).toEqual({
            openapi: '3.1.0',
            info: { title: 't', version: '1' },
            paths: { '/api/x': {} }
        })
    })

    it('should refuse a file that is not an OpenAPI document', () => {
        const path = writeSpec('- a\n- list\n')

        expect(() => loadOpenApiSpec(path)).toThrow(`${path} is not an OpenAPI document`)
    })
})
