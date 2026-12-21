import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { OpenApiSpec } from '@/src/infrastructure/open-api-file/openapi-spec.ts'

const isOpenApiSpec = (value: unknown): value is OpenApiSpec =>
    typeof value === 'object' &&
    value !== null &&
    typeof (value as OpenApiSpec).openapi === 'string' &&
    typeof (value as OpenApiSpec).paths === 'object' &&
    (value as OpenApiSpec).paths !== null

export const parseOpenApiSpec = (yaml: string, source: string): OpenApiSpec => {
    const spec: unknown = parse(yaml)
    if (!isOpenApiSpec(spec)) throw new Error(`${source} is not an OpenAPI document`)
    return spec
}

export const loadOpenapiSpecification = (): OpenApiSpec =>
    parseOpenApiSpec(
        readFileSync(join(process.cwd(), 'documentation', 'api', 'openapi.yaml'), 'utf8'),
        'documentation/api/openapi.yaml'
    )
