export type OpenApiSpecification = {
    openapi: string
    paths: Record<string, unknown>
    servers?: { url: string; description?: string }[]
    [key: string]: unknown
}

export const withServer = (spec: OpenApiSpecification, origin: string): OpenApiSpecification => ({
    ...spec,
    servers: [{ url: origin }]
})

const ORIGIN_REFERENCE = '#/components/parameters/Origin'

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

const isOriginHeader = (parameter: unknown): boolean =>
    isRecord(parameter) &&
    (parameter.$ref === ORIGIN_REFERENCE ||
        (parameter.in === 'header' && String(parameter.name).toLowerCase() === 'origin'))

const mapValues = (record: Record<string, unknown>, transform: (value: unknown) => unknown) =>
    Object.fromEntries(Object.entries(record).map(([key, value]) => [key, transform(value)]))

const operationWithoutOriginHeader = (operation: unknown): unknown =>
    isRecord(operation) && Array.isArray(operation.parameters)
        ? { ...operation, parameters: operation.parameters.filter((parameter) => !isOriginHeader(parameter)) }
        : operation

export const withoutOriginHeader = (spec: OpenApiSpecification): OpenApiSpecification => ({
    ...spec,
    paths: mapValues(spec.paths, (pathItem) =>
        isRecord(pathItem) ? mapValues(pathItem, operationWithoutOriginHeader) : pathItem
    )
})
