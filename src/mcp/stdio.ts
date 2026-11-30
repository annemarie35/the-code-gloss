import { realpathSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import type { Transport } from '@modelcontextprotocol/server'
import { serveStdio, StdioServerTransport } from '@modelcontextprotocol/server/stdio'

// stdout carries the MCP protocol: every log goes to stderr (console.error)
const log = (message: string, error?: unknown) =>
    error === undefined
        ? console.error(`[code-gloss mcp] ${message}`)
        : console.error(`[code-gloss mcp] ${message}`, error)

const DATABASE_VARIABLES = [
    'POSTGRESQL_HOST',
    'POSTGRESQL_PORT',
    'POSTGRESQL_DATABASE',
    'POSTGRESQL_USERNAME',
    'POSTGRESQL_PASSWORD'
] as const

export const missingDatabaseVariables = (env: Record<string, string | undefined>): string[] =>
    DATABASE_VARIABLES.filter((name) => !env[name])

type Options = { env?: Record<string, string | undefined>; transport?: Transport }

export const runMcpStdio = async ({ env = process.env, transport = new StdioServerTransport() }: Options = {}) => {
    const missing = missingDatabaseVariables(env)
    if (missing.length > 0) {
        log(
            `missing database variables: ${missing.join(', ')}. ` +
                'Start it from the repository with direnv: direnv exec . npm run --silent mcp'
        )
        process.exitCode = 1
        return undefined
    }

    // Loaded after the check: the pool reads the variables when its module loads
    const { createMcpDeps } = await import('@/src/composition/container')
    const { pgConnectionPool } = await import('@/infra/database/connectionPool')
    const { createMcpServer } = await import('@/src/adapters/mcp/create-mcp-server')

    // An idle client losing its connection (Postgres restarted) makes the pool emit 'error': without a listener,
    // that is an uncaught exception, and the server lives a whole session with idle clients kept forever
    pgConnectionPool.on('error', (error) => log('idle database client error', error))

    const deps = createMcpDeps()
    const handle = serveStdio(() => createMcpServer(deps), { transport, onerror: (error) => log('error', error) })

    // An idle pool keeps the process alive: close it on every end of connection, once
    let stopping: Promise<void> | undefined
    // Called from event handlers that drop the promise: a rejection would crash the process unlogged
    const attempt = async (step: () => Promise<unknown>) => {
        try {
            await step()
        } catch (error) {
            log('error on stop', error)
            process.exitCode = 1
        }
    }
    const stop = () =>
        (stopping ??= (async () => {
            // The pool is closed even if the connection fails to close: an open pool keeps the process alive
            await attempt(() => handle.close())
            await attempt(() => pgConnectionPool.end())
        })())

    // serveStdio owns transport.onclose: chain on it rather than replace it
    const closeConnection = transport.onclose
    transport.onclose = () => {
        closeConnection?.()
        void stop()
    }

    return { stop }
}

// Node resolves symlinks in import.meta.url but not in argv[1]: compare real paths
export const isEntryPoint = (moduleUrl: string, scriptPath: string | undefined): boolean => {
    if (scriptPath === undefined) return false
    try {
        return moduleUrl === pathToFileURL(realpathSync(scriptPath)).href
    } catch {
        return false
    }
}

if (isEntryPoint(import.meta.url, process.argv[1])) {
    const server = await runMcpStdio()
    if (server) {
        for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void server.stop())
    }
}
