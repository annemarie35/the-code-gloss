import http from 'http'
import { pathToFileURL } from 'url'
import { FEED_SERVER_PORT } from './feed-server'

export const OPEN_LIBRARY_SERVER_PORT = 4300

export const KNOWN_ISBN = '9780321125217'
export const UNAVAILABLE_ISBN = '9781680502398'

const BOOKS: Record<string, unknown> = {
    [KNOWN_ISBN]: {
        title: 'Domain-Driven Design',
        subtitle: 'Tackling Complexity in the Heart of Software',
        authors: [{ name: 'Eric Evans' }],
        publishers: [{ name: 'Addison-Wesley' }],
        publish_date: 'August 30, 2003',
        number_of_pages: 529,
        cover: { medium: `http://127.0.0.1:${FEED_SERVER_PORT}/thumbnail.png` }
    }
}

const json = (response: http.ServerResponse, status: number, body: unknown) =>
    response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body))

export const createOpenLibraryServer = () =>
    http.createServer((request, response) => {
        const url = new URL(request.url ?? '/', 'http://open-library.test')
        if (request.method !== 'GET' || url.pathname !== '/api/books') return json(response, 404, {})
        const bibkey = url.searchParams.get('bibkeys') ?? ''
        const isbn = bibkey.replace(/^ISBN:/, '')
        if (isbn === UNAVAILABLE_ISBN) return json(response, 503, {})
        const book = BOOKS[isbn]
        return json(response, 200, book ? { [bibkey]: book } : {})
    })

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    createOpenLibraryServer().listen(OPEN_LIBRARY_SERVER_PORT, '127.0.0.1', () =>
        console.log(`Open Library server on http://127.0.0.1:${OPEN_LIBRARY_SERVER_PORT}`)
    )
}
