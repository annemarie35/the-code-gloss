// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import http, { type IncomingMessage, type ServerResponse } from 'http'
import type { AddressInfo } from 'net'
import type { LookupAddress, LookupOptions } from 'dns'
import { openLibraryBookMetadataProvider } from '@/src/infrastructure/open-library/open-library-book-metadata-provider'
import { bookMetadataNotFound } from '@/src/core/domain/book/book-errors'
import { err, ok } from '@/src/core/shared/result'

const ISBN = '9780321125217'
const DDD_ANSWER = {
    [`ISBN:${ISBN}`]: {
        title: 'Domain-Driven Design',
        subtitle: 'Tackling Complexity in the Heart of Software',
        authors: [{ name: 'Eric Evans', url: 'https://openlibrary.org/authors/OL1A' }],
        publishers: [{ name: 'Addison-Wesley' }],
        publish_date: 'August 30, 2003',
        number_of_pages: 529,
        cover: {
            small: 'https://covers.openlibrary.org/b/id/240727-S.jpg',
            medium: 'https://covers.openlibrary.org/b/id/240727-M.jpg'
        }
    }
}

type Route = (req: IncomingMessage, res: ServerResponse) => void
let route: Route
const requests: IncomingMessage[] = []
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

const provider = (options: { timeoutMs?: number; isAllowedAddress?: (ip: string) => boolean } = {}) =>
    openLibraryBookMetadataProvider({
        baseUrl: `http://openlibrary.test:${port}`,
        lookup: fakeDns({ 'openlibrary.test': '127.0.0.1' }),
        isAllowedAddress: (ip) => ip === '127.0.0.1',
        ...options
    })

const json =
    (body: unknown, status = 200): Route =>
    (_req, res) =>
        res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body))

beforeAll(async () => {
    server = http.createServer((req, res) => {
        requests.push(req)
        route(req, res)
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    port = (server.address() as AddressInfo).port
})

afterAll(async () => {
    server.closeAllConnections()
    await new Promise((resolve) => server.close(resolve))
})

beforeEach(() => {
    requests.length = 0
    route = json({})
})

const unavailableReason = async (isbn = ISBN) => {
    const result = await provider().findByIsbn(isbn)
    return result.ok || result.error.kind !== 'book-metadata-unavailable' ? null : result.error.reason
}

describe('openLibraryBookMetadataProvider', () => {
    it('should read the book that Open Library knows', async () => {
        route = json(DDD_ANSWER)

        expect(await provider().findByIsbn(ISBN)).toEqual(
            ok({
                isbn: ISBN,
                title: 'Domain-Driven Design',
                subtitle: 'Tackling Complexity in the Heart of Software',
                authors: 'Eric Evans',
                publisher: 'Addison-Wesley',
                publishedYear: 2003,
                pageCount: 529,
                coverUrl: 'https://covers.openlibrary.org/b/id/240727-M.jpg'
            })
        )
    })

    it('should ask for the data of the ISBN, naming the application', async () => {
        route = json(DDD_ANSWER)

        await provider().findByIsbn(ISBN)

        expect(requests[0].url).toBe(`/api/books?bibkeys=ISBN%3A${ISBN}&format=json&jscmd=data`)
        expect(requests[0].headers['user-agent']).toBe(
            'the-code-gloss (+https://github.com/annemarie35/the-code-gloss)'
        )
    })

    it('should join the authors and keep the first publisher', async () => {
        route = json({
            [`ISBN:${ISBN}`]: {
                title: 'Extreme Programming Explained',
                authors: [{ name: 'Kent Beck' }, { name: 'Cynthia Andres' }],
                publishers: [{ name: 'Addison-Wesley' }, { name: 'Pearson' }]
            }
        })

        const found = await provider().findByIsbn(ISBN)

        expect(found.ok && [found.value.authors, found.value.publisher]).toEqual([
            'Kent Beck, Cynthia Andres',
            'Addison-Wesley'
        ])
    })

    it('should leave out what Open Library does not give', async () => {
        route = json({ [`ISBN:${ISBN}`]: { title: 'Domain-Driven Design', publish_date: 'unknown' } })

        expect(await provider().findByIsbn(ISBN)).toEqual(
            ok({
                isbn: ISBN,
                title: 'Domain-Driven Design',
                subtitle: null,
                authors: null,
                publisher: null,
                publishedYear: null,
                pageCount: null,
                coverUrl: null
            })
        )
    })

    it('should say when Open Library does not know the ISBN', async () => {
        expect(await provider().findByIsbn(ISBN)).toEqual(err(bookMetadataNotFound(ISBN)))
    })

    it('should tell an error status as unavailable', async () => {
        route = json({}, 500)

        expect(await unavailableReason()).toContain('500')
    })

    it('should tell an answer that is not JSON as unavailable', async () => {
        route = (_req, res) => res.writeHead(200, { 'Content-Type': 'application/json' }).end('<html>')

        expect(await unavailableReason()).toBe('Open Library answered invalid JSON')
    })

    it('should tell an answer of an unexpected shape as unavailable', async () => {
        route = json({ [`ISBN:${ISBN}`]: { title: 42 } })

        expect(await unavailableReason()).toBe('Open Library answered an unexpected shape')
    })

    it('should tell a slow answer as unavailable', async () => {
        route = () => undefined

        const result = await provider({ timeoutMs: 50 }).findByIsbn(ISBN)

        expect(result.ok ? null : result.error.kind).toBe('book-metadata-unavailable')
    })

    it('should refuse the local server with the real address rule', async () => {
        const result = await openLibraryBookMetadataProvider({
            baseUrl: `http://openlibrary.test:${port}`,
            lookup: fakeDns({ 'openlibrary.test': '127.0.0.1' })
        }).findByIsbn(ISBN)

        expect(result.ok ? null : result.error.kind).toBe('book-metadata-unavailable')
        expect(requests).toEqual([])
    })
})
