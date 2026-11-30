// @vitest-environment node
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { missingDatabaseVariables, runMcpStdio } from '@/src/mcp/stdio'
import { pgConnectionPool } from '@/infra/database/connectionPool'

vi.mock('pg')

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
})
