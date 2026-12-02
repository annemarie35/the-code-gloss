// @vitest-environment node
import { Client } from '@modelcontextprotocol/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('pg')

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
