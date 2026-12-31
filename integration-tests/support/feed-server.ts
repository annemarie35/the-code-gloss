import http from 'http'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { pathToFileURL } from 'url'

export const FEED_SERVER_PORT = 4100

const FIXTURES = resolve(import.meta.dirname, '../fixtures')
const FIXTURE_NAME = /^\/([\w-]+\.(xml|png|svg))$/
const CONTENT_TYPES: Record<string, string> = {
    xml: 'application/rss+xml; charset=utf-8',
    png: 'image/png',
    svg: 'image/svg+xml'
}

export const createFeedServer = () =>
    http.createServer((request, response) => {
        if (request.url === '/broken.xml') {
            response.writeHead(500).end()
            return
        }
        const [, name, extension] = FIXTURE_NAME.exec(request.url ?? '') ?? []
        const file = name && resolve(FIXTURES, name)
        if (!file || !existsSync(file)) {
            response.writeHead(404).end()
            return
        }
        response.writeHead(200, { 'Content-Type': CONTENT_TYPES[extension] }).end(readFileSync(file))
    })

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    createFeedServer().listen(FEED_SERVER_PORT, '127.0.0.1', () =>
        console.log(`Feed server on http://127.0.0.1:${FEED_SERVER_PORT}`)
    )
}
