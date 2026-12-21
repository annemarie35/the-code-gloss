import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { OpenApiSpecification } from '@/src/core/domain/api-docs/openapi-specification.ts'

const isOpenApiSpecification = (value: unknown): value is OpenApiSpecification =>
    typeof value === 'object' &&
    value !== null &&
    typeof (value as OpenApiSpecification).openapi === 'string' &&
    typeof (value as OpenApiSpecification).paths === 'object' &&
    (value as OpenApiSpecification).paths !== null

export const parseOpenApiSpecification = (yaml: string, source: string): OpenApiSpecification => {
    const spec: unknown = parse(yaml)
    if (!isOpenApiSpecification(spec)) throw new Error(`${source} is not an OpenAPI document`)
    return spec
}

export const loadOpenapiSpecification = (): OpenApiSpecification =>
    parseOpenApiSpecification(
        readFileSync(join(process.cwd(), 'documentation', 'api', 'openapi.yaml'), 'utf8'),
        'documentation/api/openapi.yaml'
    )
