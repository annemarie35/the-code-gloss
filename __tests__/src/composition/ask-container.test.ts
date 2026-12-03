// @vitest-environment node
import { Client } from '@modelcontextprotocol/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

vi.mock('pg')
// The real server, watched: the page asks it for smaller pages than Claude Code does
vi.mock('@/src/adapters/mcp/create-mcp-server', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/src/adapters/mcp/create-mcp-server')>()
    return { ...actual, createMcpServer: vi.fn(actual.createMcpServer) }
})

beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key')
})

afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
})

describe('createAskDeps', () => {
    it('should give the askGloses use case', async () => {
        const { createAskDeps } = await import('@/src/composition/ask-container')

        expect(await createAskDeps()).toEqual({ askGloses: expect.any(Function) })
    })

    it('should connect to the in-process MCP server once, then reuse the connection', async () => {
        const connect = vi.spyOn(Client.prototype, 'connect')
        const { createAskDeps } = await import('@/src/composition/ask-container')

        await createAskDeps()
        await createAskDeps()

        expect(connect).toHaveBeenCalledTimes(1)
    })

    it('should build the use case once, with its Claude client, and give it to every question', async () => {
        const { createAskDeps } = await import('@/src/composition/ask-container')

        const first = await createAskDeps()
        const second = await createAskDeps()

        expect(second.askGloses).toBe(first.askGloses)
    })

    it('should expose an ask controller that connects only when a question comes', async () => {
        const connect = vi.spyOn(Client.prototype, 'connect')
        const { askContainer } = await import('@/src/composition/ask-container')

        expect(askContainer.askController).toEqual({ ask: expect.any(Function) })
        expect(connect).not.toHaveBeenCalled()
    })

    it('should try to connect again after a failed connection', async () => {
        const connect = vi.spyOn(Client.prototype, 'connect').mockRejectedValueOnce(new Error('handshake failed'))
        const { createAskDeps } = await import('@/src/composition/ask-container')

        await expect(createAskDeps()).rejects.toThrow('handshake failed')
        expect(await createAskDeps()).toEqual({ askGloses: expect.any(Function) })
        expect(connect).toHaveBeenCalledTimes(2)
    })
})

describe('askContainer', () => {
    it('should answer 502 assistant-unavailable when the dependencies cannot be built', async () => {
        vi.spyOn(Client.prototype, 'connect').mockRejectedValue(new Error('handshake failed'))
        vi.spyOn(console, 'warn').mockImplementation(() => {})
        const { askContainer } = await import('@/src/composition/ask-container')
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await askContainer.askController.ask({ body: '{"question":"What about TDD?"}' }, res)

        expect(res.status).toHaveBeenCalledWith(502)
        expect(json).toHaveBeenCalledWith({
            error: "L'assistant ne peut pas répondre pour le moment",
            code: 'assistant-unavailable'
        })
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('handshake failed'))
    })

    it('should ask the MCP server for at most 20 gloses a call, to keep each question cheap', async () => {
        const { createMcpServer } = await import('@/src/adapters/mcp/create-mcp-server')
        const { createAskDeps } = await import('@/src/composition/ask-container')

        await createAskDeps()

        expect(createMcpServer).toHaveBeenCalledWith(expect.anything(), { maxItems: 20 })
    })
})
