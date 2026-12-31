// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import http, { type IncomingMessage, type ServerResponse } from 'http'
import type { AddressInfo } from 'net'
import type { LookupAddress, LookupOptions } from 'dns'
import { httpThumbnailFetcher } from '@/src/infrastructure/thumbnail/http-thumbnail-fetcher'
import { invalidThumbnail } from '@/src/core/domain/food/food-errors'
import { MAX_THUMBNAIL_BYTES } from '@/src/core/domain/food/thumbnail'
import { err, ok } from '@/src/core/shared/result'

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00])
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')

type Route = (req: IncomingMessage, res: ServerResponse) => void
const routes: Record<string, Route> = {}
const hits: string[] = []
let server: http.Server
let port: number

const fakeDns =
    (answers: Record<string, string>) =>
    (
        hostname: string,
        _options: LookupOptions,
        callback: (error: NodeJS.ErrnoException | null, addresses: LookupAddress[]) => void
    ) => {
        const address = answers[hostname]
        if (!address) return callback(Object.assign(new Error(`ENOTFOUND ${hostname}`), { code: 'ENOTFOUND' }), [])
        callback(null, [{ address, family: 4 }])
    }

const fetcher = (isAllowedAddress = (ip: string) => ip === '127.0.0.1') =>
    httpThumbnailFetcher({
        lookup: fakeDns({ 'images.test': '127.0.0.1', 'internal.test': '10.0.0.5' }),
        isAllowedAddress
    })
const imageUrl = (path: string, host = 'images.test') => `http://${host}:${port}${path}`

beforeAll(async () => {
    server = http.createServer((req, res) => {
        hits.push(req.url ?? '')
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
    hits.length = 0
    for (const path of Object.keys(routes)) delete routes[path]
})

const image =
    (body: Buffer, contentType = 'image/png'): Route =>
    (_req, res) =>
        res.writeHead(200, { 'Content-Type': contentType }).end(body)

describe('httpThumbnailFetcher', () => {
    it('should copy a PNG image, typed by its bytes', async () => {
        routes['/a.png'] = image(PNG)

        expect(await fetcher().fetch(imageUrl('/a.png'))).toEqual(
            ok({ contentType: 'image/png', bytes: new Uint8Array(PNG) })
        )
    })

    it('should type the image by its bytes, whatever the server announces', async () => {
        routes['/a'] = image(PNG, 'text/html')

        const result = await fetcher().fetch(imageUrl('/a'))

        expect(result.ok && result.value.contentType).toBe('image/png')
    })

    it('should refuse an SVG image, even announced as one', async () => {
        routes['/a.svg'] = image(SVG, 'image/svg+xml')

        expect(await fetcher().fetch(imageUrl('/a.svg'))).toEqual(
            err(invalidThumbnail("La miniature n'est pas une image PNG, JPEG, WebP ou GIF"))
        )
    })

    it('should refuse an image bigger than 1 MiB', async () => {
        routes['/big.png'] = image(Buffer.concat([PNG, Buffer.alloc(MAX_THUMBNAIL_BYTES)]))

        expect(await fetcher().fetch(imageUrl('/big.png'))).toEqual(
            err(invalidThumbnail('La miniature ne doit pas dépasser 1 Mio'))
        )
    })

    it('should accept an image of exactly 1 MiB', async () => {
        routes['/limit.png'] = image(Buffer.concat([PNG, Buffer.alloc(MAX_THUMBNAIL_BYTES - PNG.length)]))

        expect((await fetcher().fetch(imageUrl('/limit.png'))).ok).toBe(true)
    })

    it('should tell an error status as an unavailable thumbnail', async () => {
        const result = await fetcher().fetch(imageUrl('/missing.png'))

        expect(result).toEqual(
            err({
                kind: 'thumbnail-unavailable',
                message: `Miniature inaccessible : ${imageUrl('/missing.png')}`,
                url: imageUrl('/missing.png'),
                reason: 'statut HTTP 404'
            })
        )
    })

    it('should refuse a name that resolves to a private address, without connecting', async () => {
        const result = await fetcher().fetch(imageUrl('/a.png', 'internal.test'))

        expect(!result.ok && result.error.kind).toBe('thumbnail-unavailable')
        expect(!result.ok && 'reason' in result.error && result.error.reason).toMatch(/adresse interdite : 10\.0\.0\.5/)
        expect(hits).toEqual([])
    })

    it('should refuse a redirect to a private address', async () => {
        routes['/moved.png'] = (_req, res) => res.writeHead(302, { Location: 'http://10.0.0.5/a.png' }).end()

        const result = await fetcher().fetch(imageUrl('/moved.png'))

        expect(!result.ok && 'reason' in result.error && result.error.reason).toMatch(/adresse interdite/)
    })

    it('should refuse the local test server with the real rule', async () => {
        routes['/a.png'] = image(PNG)

        const result = await httpThumbnailFetcher().fetch(`http://127.0.0.1:${port}/a.png`)

        expect(!result.ok && result.error.kind).toBe('thumbnail-unavailable')
        expect(hits).toEqual([])
    })
})
