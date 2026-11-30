// @vitest-environment node
import { Client, LATEST_PROTOCOL_VERSION } from '@modelcontextprotocol/client'
import { getDefaultEnvironment, StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { spawn } from 'child_process'
import { once } from 'events'
import { readFileSync } from 'fs'
import { createInterface } from 'readline'
import packageJson from '@/package.json'
import { resolve } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const { Pool } = pkg

// Launches `npm run mcp` for real: catches what Vitest's resolver hides (imports, entry point, stdout)
describe('npm run mcp', () => {
    let container: StartedPostgreSqlContainer
    let client: Client
    let serverEnv: Record<string, string>

    beforeAll(async () => {
        container = await new PostgreSqlContainer('postgres:16-alpine').start()
        const pool = new Pool({ connectionString: container.getConnectionUri() })
        try {
            await pool.query(readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8'))
            await pool.query(
                `INSERT INTO gloses (title, description, tags, created_at, themes)
                 VALUES ('TDD', 'Write a failing test first.', 'tests', '2026-11-24T10:00:00Z', '{CRAFT}')`
            )
        } finally {
            await pool.end()
        }

        serverEnv = {
            ...getDefaultEnvironment(),
            POSTGRESQL_HOST: container.getHost(),
            POSTGRESQL_PORT: String(container.getPort()),
            POSTGRESQL_DATABASE: container.getDatabase(),
            POSTGRESQL_USERNAME: container.getUsername(),
            POSTGRESQL_PASSWORD: container.getPassword()
        }
        const transport = new StdioClientTransport({
            command: 'npm',
            args: ['run', '--silent', 'mcp'],
            env: serverEnv,
            stderr: 'inherit'
        })
        client = new Client({ name: 'smoke-test', version: '1.0.0' })
        await client.connect(transport)
    }, 90_000)

    afterAll(async () => {
        await client?.close()
        await container?.stop()
    })

    it('should list the three tools', async () => {
        const { tools } = await client.listTools()

        expect(tools.map((tool) => tool.name).sort()).toEqual(['list_feed_subscriptions', 'read_feed', 'search_gloses'])
    })

    it('should search the gloses of the database', async () => {
        const result = await client.callTool({ name: 'search_gloses', arguments: { themes: ['CRAFT'] } })

        expect(result.structuredContent).toMatchObject({ gloses: [{ title: 'TDD', themes: ['CRAFT'] }], total: 1 })
    })

    it('should answer an unknown subscription with an error', async () => {
        const result = await client.callTool({ name: 'read_feed', arguments: { id: 999 } })

        expect(result.isError).toBe(true)
    })

    // Its own process, driven by hand: the SDK client hides the exit code and sends SIGTERM after 2s.
    // A query leaves an idle client in the pool, the one that would keep the process alive
    const startQueriedServer = async (command: string, args: string[]) => {
        const server = spawn(command, args, {
            env: { ...process.env, ...serverEnv },
            stdio: ['pipe', 'pipe', 'inherit'] as const
        })
        const exited = once(server, 'exit')
        const responses = createInterface({ input: server.stdout })[Symbol.asyncIterator]()
        const send = (message: object) => server.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`)

        send({
            id: 1,
            method: 'initialize',
            params: {
                protocolVersion: LATEST_PROTOCOL_VERSION,
                capabilities: {},
                clientInfo: { name: 'exit-test', version: '1.0.0' }
            }
        })
        await responses.next()
        send({ method: 'notifications/initialized' })
        send({ id: 2, method: 'tools/call', params: { name: 'search_gloses', arguments: {} } })
        const { value } = await responses.next()
        expect(JSON.parse(value ?? '{}').result.structuredContent.total).toBe(1)

        return { server, exited }
    }

    it('should exit cleanly on its own when stdin closes, with a pool that has open connections', async () => {
        const { server, exited } = await startQueriedServer('npm', ['run', '--silent', 'mcp'])

        try {
            server.stdin.end()

            // A crash on shutdown exits with 1, a hang hits the test timeout
            expect(await exited).toEqual([0, null])
        } finally {
            server.kill('SIGKILL') // no-op once it has exited
        }
    }, 30_000)

    // node itself, not npm, so the signal reaches the server and not npm's handling of its child
    it.each(['SIGTERM', 'SIGINT'] as const)(
        'should exit cleanly on %s, with stdin still open and a pool that has open connections',
        async (signal) => {
            const [command, ...args] = packageJson.scripts.mcp.split(' ')
            const { server, exited } = await startQueriedServer(command, args)

            try {
                server.kill(signal)

                // Without the handler, node dies from the signal ([null, signal]): only a clean stop exits with 0
                expect(await exited).toEqual([0, null])
            } finally {
                server.kill('SIGKILL') // no-op once it has exited
            }
        },
        30_000
    )
})
