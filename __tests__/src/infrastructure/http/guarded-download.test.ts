// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import http, { type IncomingMessage, type ServerResponse } from 'http'
import type { AddressInfo } from 'net'
import { guardedDownload, GuardedDownloadOptions } from '@/src/infrastructure/http/guarded-download'

type Route = (req: IncomingMessage, res: ServerResponse) => void
const routes: Record<string, Route> = {}
const headersSeen: http.IncomingHttpHeaders[] = []
let server: http.Server
let port: number

const onlyTestServer = (ip: string) => ip === '127.0.0.1'
const download = (options: Partial<GuardedDownloadOptions> = {}) =>
    guardedDownload({
        isAllowedAddress: onlyTestServer,
        maxBytes: 10,
        accept: 'text/plain',
        userAgent: 'code-gloss test',
        ...options
    })
const localUrl = (path: string) => `http://127.0.0.1:${port}${path}`

beforeAll(async () => {
    server = http.createServer((req, res) => {
        headersSeen.push(req.headers)
        const route = routes[req.url ?? '']
        if (route) return route(req, res)
        res.writeHead(404).end()
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    port = (server.address() as AddressInfo).port
})

afterAll(async () => {
    server.closeAllConnections()
    await new Promise((resolve) => server.close(resolve))
})

beforeEach(() => {
    headersSeen.length = 0
    for (const path of Object.keys(routes)) delete routes[path]
})

const text =
    (body: string, contentType = 'text/plain'): Route =>
    (_req, res) =>
        res.writeHead(200, { 'Content-Type': contentType }).end(body)

describe('guardedDownload', () => {
    it('should give the bytes of the body, asking with the given Accept and User-Agent', async () => {
        routes['/a'] = text('bonjour')

        const result = await download()(localUrl('/a'))

        expect(result.ok && result.value.toString()).toBe('bonjour')
        expect(headersSeen[0]).toMatchObject({ accept: 'text/plain', 'user-agent': 'code-gloss test' })
    })

    it('should accept any content type unless told otherwise', async () => {
        routes['/a'] = text('<svg/>', 'image/svg+xml')

        expect((await download()(localUrl('/a'))).ok).toBe(true)
    })

    it('should tell a refused content type', async () => {
        routes['/a'] = text('<html/>', 'text/html')

        expect(await download({ acceptsContentType: (type) => type === 'text/plain' })(localUrl('/a'))).toEqual({
            ok: false,
            error: { kind: 'refused-content-type', reason: 'type de contenu refusé : text/html' }
        })
    })

    it('should tell a body bigger than the limit', async () => {
        routes['/a'] = (_req, res) => {
            res.writeHead(200, { 'Content-Type': 'text/plain' })
            res.write('123456')
            res.end('7890A')
        }

        expect(await download()(localUrl('/a'))).toEqual({
            ok: false,
            error: { kind: 'too-large', reason: 'contenu trop gros : plus de 10 octets' }
        })
    })

    it('should tell an announced length bigger than the limit', async () => {
        routes['/a'] = (_req, res) => res.writeHead(200, { 'Content-Type': 'text/plain', 'Content-Length': 11 }).end()

        expect(await download()(localUrl('/a'))).toEqual({
            ok: false,
            error: { kind: 'too-large', reason: 'contenu trop gros : plus de 10 octets annoncés' }
        })
    })

    it('should tell an error status as unavailable', async () => {
        expect(await download()(localUrl('/missing'))).toEqual({
            ok: false,
            error: { kind: 'unavailable', reason: 'statut HTTP 404' }
        })
    })

    it('should tell a private address as unavailable, without connecting', async () => {
        const result = await download({ isAllowedAddress: () => false })(localUrl('/a'))

        expect(result).toEqual({
            ok: false,
            error: { kind: 'unavailable', reason: '127.0.0.1 résout vers une adresse interdite : 127.0.0.1' }
        })
        expect(headersSeen).toEqual([])
    })

    it('should tell a slow server as unavailable', async () => {
        routes['/slow'] = () => undefined

        expect(await download({ timeoutMs: 50 })(localUrl('/slow'))).toEqual({
            ok: false,
            error: { kind: 'unavailable', reason: 'délai dépassé (50 ms)' }
        })
    })
})
