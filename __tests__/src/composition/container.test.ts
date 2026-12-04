import { describe, expect, it, vi } from 'vitest'
import { container, createMcpDeps } from '@/src/composition/container'

vi.mock('pg')
// The routes import this module: it must not load the MCP SDK
vi.mock('@modelcontextprotocol/server', () => {
    throw new Error('the container must not load the MCP SDK')
})

describe('container', () => {
    it('should expose a feeds controller wired with its use cases', () => {
        expect(container.feedsController).toEqual({
            list: expect.any(Function),
            subscribe: expect.any(Function),
            unsubscribe: expect.any(Function),
            items: expect.any(Function)
        })
    })

    it('should expose a gloses controller wired with its use case', () => {
        expect(container.glosesController).toEqual({ add: expect.any(Function) })
    })
})

describe('createMcpDeps', () => {
    it('should give the use cases of the mcp tools', () => {
        expect(createMcpDeps()).toEqual({
            searchGloses: expect.any(Function),
            listFeedSubscriptions: expect.any(Function),
            readFeed: expect.any(Function)
        })
    })
})
