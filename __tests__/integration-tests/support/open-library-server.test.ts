// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Server } from 'http'
import type { AddressInfo } from 'net'
import { createOpenLibraryServer, KNOWN_ISBN, UNAVAILABLE_ISBN } from '@/integration-tests/support/open-library-server'
import { openLibraryBookMetadataProvider } from '@/src/infrastructure/open-library/open-library-book-metadata-provider'
import { bookMetadataNotFound } from '@/src/core/domain/book/book-errors'
import { err, ok } from '@/src/core/shared/result'

describe('createOpenLibraryServer', () => {
    let server: Server
    let baseUrl: string

    beforeAll(async () => {
        server = createOpenLibraryServer()
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
        baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    })

    afterAll(async () => {
        await new Promise((resolve) => server.close(resolve))
    })

    const provider = () => openLibraryBookMetadataProvider({ baseUrl, isAllowedAddress: (ip) => ip === '127.0.0.1' })

    it('should answer the request of the real provider with the book it knows, its cover on the fixture server', async () => {
        expect(await provider().findByIsbn(KNOWN_ISBN)).toEqual(
            ok({
                isbn: KNOWN_ISBN,
                title: 'Domain-Driven Design',
                subtitle: 'Tackling Complexity in the Heart of Software',
                authors: 'Eric Evans',
                publisher: 'Addison-Wesley',
                publishedYear: 2003,
                pageCount: 529,
                coverUrl: 'http://127.0.0.1:4100/thumbnail.png'
            })
        )
    })

    it('should know no other book', async () => {
        expect(await provider().findByIsbn('9780321146533')).toEqual(err(bookMetadataNotFound('9780321146533')))
    })

    it('should be unavailable for its unavailable ISBN', async () => {
        const result = await provider().findByIsbn(UNAVAILABLE_ISBN)

        expect(result.ok ? null : result.error.kind).toBe('book-metadata-unavailable')
    })
})
