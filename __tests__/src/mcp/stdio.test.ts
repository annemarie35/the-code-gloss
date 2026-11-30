// @vitest-environment node
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isEntryPoint, missingDatabaseVariables, runMcpStdio } from '@/src/mcp/stdio'
import { pgConnectionPool } from '@/infra/database/connectionPool'
import { serveStdio } from '@modelcontextprotocol/server/stdio'

vi.mock('pg')
vi.mock('@modelcontextprotocol/server/stdio', async (importOriginal) => {
    const original = await importOriginal<typeof import('@modelcontextprotocol/server/stdio')>()
    return { ...original, serveStdio: vi.fn(original.serveStdio) }
})

const env = {
    POSTGRESQL_HOST: 'localhost',
    POSTGRESQL_PORT: '5432',
    POSTGRESQL_DATABASE: 'postgres',
    POSTGRESQL_USERNAME: 'username',
    POSTGRESQL_PASSWORD: 'password'
}

describe('missingDatabaseVariables', () => {
    it('should find nothing missing in a complete configuration', () => {
        expect(missingDatabaseVariables(env)).toEqual([])
    })

    it('should name every missing or empty variable', () => {
        expect(missingDatabaseVariables({ ...env, POSTGRESQL_HOST: undefined, POSTGRESQL_PASSWORD: '' })).toEqual([
            'POSTGRESQL_HOST',
            'POSTGRESQL_PASSWORD'
        ])
    })
})

describe('isEntryPoint', () => {
    let directory: string
    let script: string

    beforeEach(() => {
        // import.meta.url is a real path, and the temp directory itself may sit behind a symlink (macOS)
        directory = realpathSync(mkdtempSync(join(tmpdir(), 'stdio-entry-')))
        script = join(directory, 'stdio.ts')
        writeFileSync(script, '')
    })

    afterEach(() => rmSync(directory, { recursive: true, force: true }))

    it('should recognise the script launched by node', () => {
        expect(isEntryPoint(pathToFileURL(script).href, script)).toBe(true)
    })

    it('should recognise the script launched through a symlinked path', () => {
        const link = join(directory, 'link')
        symlinkSync(directory, link)

        expect(isEntryPoint(pathToFileURL(script).href, join(link, 'stdio.ts'))).toBe(true)
    })

    it('should not start when imported by another module', () => {
        expect(isEntryPoint(pathToFileURL(script).href, join(directory, 'other.ts'))).toBe(false)
        expect(isEntryPoint(pathToFileURL(script).href, undefined)).toBe(false)
    })
})

describe('runMcpStdio', () => {
    let stderr: ReturnType<typeof vi.spyOn>

    beforeEach(() => {
        stderr = vi.spyOn(console, 'error').mockImplementation(() => {})
        vi.mocked(pgConnectionPool.end).mockClear()
    })

    afterEach(() => {
        process.exitCode = undefined
        vi.restoreAllMocks()
    })

    it('should refuse to start without the database configuration', async () => {
        const [, serverTransport] = InMemoryTransport.createLinkedPair()

        const server = await runMcpStdio({ env: { ...env, POSTGRESQL_PORT: undefined }, transport: serverTransport })

        expect(server).toBeUndefined()
        expect(process.exitCode).toBe(1)
        expect(stderr).toHaveBeenCalledWith(expect.stringContaining('POSTGRESQL_PORT'))
    })

    it('should serve the code-gloss tools on the transport', async () => {
        const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
        const server = await runMcpStdio({ env, transport: serverTransport })
        const client = new Client({ name: 'test-client', version: '1.0.0' })
        await client.connect(clientTransport)

        const { tools } = await client.listTools()

        expect(tools.map((tool) => tool.name).sort()).toEqual(['list_feed_subscriptions', 'read_feed', 'search_gloses'])
        await client.close()
        await server?.stop()
    })

    it('should close the database pool once when the client disconnects', async () => {
        const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
        const server = await runMcpStdio({ env, transport: serverTransport })
        const client = new Client({ name: 'test-client', version: '1.0.0' })
        await client.connect(clientTransport)

        await client.close()
        await vi.waitFor(() => expect(pgConnectionPool.end).toHaveBeenCalled())
        await server?.stop()

        expect(pgConnectionPool.end).toHaveBeenCalledTimes(1)
    })

    it('should close the connection then the pool once when stopped', async () => {
        const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
        const server = await runMcpStdio({ env, transport: serverTransport })
        const client = new Client({ name: 'test-client', version: '1.0.0' })
        const clientClosed = new Promise<void>((resolve) => (client.onclose = resolve))
        await client.connect(clientTransport)

        await Promise.all([server?.stop(), server?.stop()])

        await clientClosed
        expect(pgConnectionPool.end).toHaveBeenCalledTimes(1)
    })

    // Without a listener, pg's 'error' on an idle client (Postgres restarted) is an uncaught exception
    it('should log an idle database client error instead of crashing', async () => {
        const [, serverTransport] = InMemoryTransport.createLinkedPair()
        const server = await runMcpStdio({ env, transport: serverTransport })

        const onError = vi.mocked(pgConnectionPool.on).mock.calls.find(([event]) => event === 'error')?.[1] as
            ((error: Error) => void) | undefined
        const lost = new Error('terminating connection due to administrator command')
        onError?.(lost)

        expect(onError).toBeDefined()
        expect(stderr).toHaveBeenCalledWith('[code-gloss mcp] idle database client error', lost)
        await server?.stop()
    })

    it('should log a failure on stop instead of rejecting', async () => {
        vi.mocked(pgConnectionPool.end).mockRejectedValueOnce(new Error('connection lost'))
        const [, serverTransport] = InMemoryTransport.createLinkedPair()
        const server = await runMcpStdio({ env, transport: serverTransport })

        await expect(server?.stop()).resolves.toBeUndefined()

        expect(stderr).toHaveBeenCalledWith('[code-gloss mcp] error on stop', expect.any(Error))
        expect(process.exitCode).toBe(1)
    })

    // serveStdio 2.4 reports close errors instead of rejecting: this guards against a version that rejects,
    // since an open pool keeps the process alive
    it('should still close the pool when closing the connection rejects', async () => {
        vi.mocked(serveStdio).mockReturnValueOnce({
            close: async () => {
                throw new Error('connection stuck')
            }
        })
        const [, serverTransport] = InMemoryTransport.createLinkedPair()
        const server = await runMcpStdio({ env, transport: serverTransport })

        await expect(server?.stop()).resolves.toBeUndefined()

        expect(pgConnectionPool.end).toHaveBeenCalledTimes(1)
        expect(stderr).toHaveBeenCalledWith(
            '[code-gloss mcp] error on stop',
            expect.objectContaining({ message: 'connection stuck' })
        )
        expect(process.exitCode).toBe(1)
    })
})
