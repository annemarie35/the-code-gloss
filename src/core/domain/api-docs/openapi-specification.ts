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
