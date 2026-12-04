import http from 'http'
import { existsSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { pathToFileURL } from 'url'

export const FEED_SERVER_PORT = 4100

const FIXTURES = resolve(import.meta.dirname, '../fixtures')
const FIXTURE_NAME = /^\/([\w-]+\.xml)$/

export const createFeedServer = () =>
    http.createServer((request, response) => {
        if (request.url === '/broken.xml') {
            response.writeHead(500).end()
            return
        }
        const name = FIXTURE_NAME.exec(request.url ?? '')?.[1]
        const file = name && resolve(FIXTURES, name)
        if (!file || !existsSync(file)) {
            response.writeHead(404).end()
            return
        }
        response.writeHead(200, { 'Content-Type': 'application/rss+xml; charset=utf-8' }).end(readFileSync(file))
    })

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    createFeedServer().listen(FEED_SERVER_PORT, '127.0.0.1', () =>
        console.log(`Feed server on http://127.0.0.1:${FEED_SERVER_PORT}`)
    )
}
