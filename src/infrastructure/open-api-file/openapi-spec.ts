export type OpenApiSpec = {
    openapi: string
    paths: Record<string, unknown>
    servers?: { url: string; description?: string }[]
    [key: string]: unknown
}

export const withServer = (spec: OpenApiSpec, origin: string): OpenApiSpec => ({ ...spec, servers: [{ url: origin }] })
