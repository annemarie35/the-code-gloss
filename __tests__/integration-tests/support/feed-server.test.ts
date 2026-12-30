// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Server } from 'http'
import type { AddressInfo } from 'net'
import { createFeedServer } from '@/integration-tests/support/feed-server'
import { parseFeed } from '@/src/core/domain/feed/parse-feed'

describe('createFeedServer', () => {
    let server: Server
    let baseUrl: string

    beforeAll(async () => {
        server = createFeedServer()
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
        baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    })

    afterAll(async () => {
        await new Promise((resolve) => server.close(resolve))
    })

    it('should serve the craft feed as RSS, with its two known articles', async () => {
        const response = await fetch(`${baseUrl}/craft-feed.xml`)

        expect(response.status).toBe(200)
        expect(response.headers.get('content-type')).toBe('application/rss+xml; charset=utf-8')
        const feed = parseFeed(await response.text())
        expect(feed.title).toBe('Craft feed')
        expect(feed.items.map((item) => item.title)).toEqual(['Mechanical sympathy', 'Boy scout rule'])
    })

    it('should serve the thumbnail as a PNG image', async () => {
        const response = await fetch(`${baseUrl}/thumbnail.png`)

        expect(response.status).toBe(200)
        expect(response.headers.get('content-type')).toBe('image/png')
        expect([...new Uint8Array(await response.arrayBuffer()).slice(0, 8)]).toEqual([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a
        ])
    })

    it('should serve the drawing as an SVG image', async () => {
        const response = await fetch(`${baseUrl}/drawing.svg`)

        expect(response.status).toBe(200)
        expect(response.headers.get('content-type')).toBe('image/svg+xml')
        expect(await response.text()).toContain('<svg')
    })

    it('should answer 500 for the broken feed', async () => {
        expect((await fetch(`${baseUrl}/broken.xml`)).status).toBe(500)
    })

    it('should answer 404 for an unknown path, and never leave the fixtures folder', async () => {
        expect((await fetch(`${baseUrl}/missing.xml`)).status).toBe(404)
        expect((await fetch(`${baseUrl}/missing.png`)).status).toBe(404)
        expect((await fetch(`${baseUrl}/..%2Fsupport%2Ffeed-server.ts`)).status).toBe(404)
    })
})
