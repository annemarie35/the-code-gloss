import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import type { OpenApiSpec } from '@/src/helpers/openapi-spec'

const SPEC_PATH = join(process.cwd(), 'documentation', 'api', 'openapi.yaml')

const isOpenApiSpec = (value: unknown): value is OpenApiSpec =>
    typeof value === 'object' &&
    value !== null &&
    typeof (value as OpenApiSpec).openapi === 'string' &&
    typeof (value as OpenApiSpec).paths === 'object' &&
    (value as OpenApiSpec).paths !== null

export const loadOpenApiSpec = (path: string = SPEC_PATH): OpenApiSpec => {
    const spec: unknown = parse(readFileSync(path, 'utf8'))
    if (!isOpenApiSpec(spec)) throw new Error(`${path} is not an OpenAPI document`)
    return spec
}
