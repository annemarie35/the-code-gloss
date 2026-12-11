// @vitest-environment node
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMcpServer, McpDeps } from '@/src/adapters/mcp/create-mcp-server'
import { feedNotFound, feedUnavailable } from '@/src/core/domain/feed/feed-errors'
import { err, ok } from '@/src/core/shared/result'
import { aGlose } from '@/__tests__/fakes/in-memory-glose-repository'

const tdd = aGlose({ id: 1, title: 'TDD', themes: ['CRAFT'] })
const sympathy = aGlose({ id: 2, title: 'Mechanical sympathy', themes: ['SOFTWARE_ENGINEERING'] })
const subscription = { id: 7, url: 'https://a.example.com/feed.xml', createdAt: new Date('2026-11-24T10:00:00.000Z') }
const feed = {
    title: 'A blog',
    items: [
        { title: 'First', description: 'One', link: 'https://a.example.com/1', pubDate: '2026-11-24' },
        { title: 'Second', description: 'Two', link: 'https://a.example.com/2', pubDate: '2026-11-25' }
    ]
}

const deps = (overrides: Partial<McpDeps> = {}): McpDeps => ({
    searchGloses: async () => [tdd, sympathy],
    listFeedSubscriptions: async () => [subscription],
    readFeed: async () => ok(feed),
    ...overrides
})

let client: Client | undefined

const connect = async (mcpDeps: McpDeps, options?: { maxItems?: number }) => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    await createMcpServer(mcpDeps, options).connect(serverTransport)
    client = new Client({ name: 'test-client', version: '1.0.0' })
    await client.connect(clientTransport)
    return client
}

const call = (c: Client, name: string, args: Record<string, unknown> = {}) => c.callTool({ name, arguments: args })

afterEach(async () => {
    await client?.close()
    client = undefined
    vi.restoreAllMocks()
})

describe('createMcpServer', () => {
    it('should expose three read-only tools', async () => {
        const c = await connect(deps())

        const { tools } = await c.listTools()

        expect(tools.map((tool) => tool.name).sort()).toEqual(['list_feed_subscriptions', 'read_feed', 'search_gloses'])
        for (const tool of tools) {
            expect(tool.annotations?.readOnlyHint).toBe(true)
            expect(tool.description).toBeTruthy()
        }
    })

    describe('search_gloses', () => {
        it('should declare the introduction year of a glose, which may be null, in its output schema', async () => {
            const c = await connect(deps())

            const { tools } = await c.listTools()

            const searchGloses = tools.find((tool) => tool.name === 'search_gloses')
            const properties = searchGloses?.outputSchema?.properties as Record<
                string,
                { items: { properties: object } }
            >
            const gloses = properties.gloses
            expect(gloses.items.properties).toHaveProperty('introduction_year')
        })

        it('should pass the query and the themes to the use case and return the gloses', async () => {
            const searchGloses = vi.fn(async () => [tdd])
            const c = await connect(deps({ searchGloses }))

            const result = await call(c, 'search_gloses', { query: 'tdd', themes: ['CRAFT'] })

            expect(searchGloses).toHaveBeenCalledWith({ query: 'tdd', themes: ['CRAFT'] })
            expect(result.isError).toBeFalsy()
            expect(result.structuredContent).toEqual({ gloses: [tdd], total: 1, truncated: false })
            expect(result.content).toEqual([{ type: 'text', text: expect.stringContaining('TDD') }])
        })

        it('should reject an unknown theme', async () => {
            const searchGloses = vi.fn(async () => [])
            const c = await connect(deps({ searchGloses }))

            const result = await call(c, 'search_gloses', { themes: ['COOKING'] })

            expect(result.isError).toBe(true)
            expect(searchGloses).not.toHaveBeenCalled()
        })

        it('should say when the gloses are truncated', async () => {
            const c = await connect(deps(), { maxItems: 1 })

            const result = await call(c, 'search_gloses')

            expect(result.structuredContent).toEqual({
                gloses: [tdd],
                total: 2,
                truncated: true,
                hint: 'Showing gloses 1 to 1 of 2: narrow the search with a query or themes, or call again with offset 1 for the next ones.',
                nextOffset: 1
            })
            expect(result.content).toEqual([{ type: 'text', text: expect.stringContaining('1 to 1 of 2') }])
        })

        // Without paging, every glose past the first page was unreachable without a query
        it('should reach the gloses after the first page with an offset', async () => {
            const searchGloses = vi.fn(async () => [tdd, sympathy])
            const c = await connect(deps({ searchGloses }), { maxItems: 1 })

            const result = await call(c, 'search_gloses', { offset: 1 })

            expect(searchGloses).toHaveBeenCalledWith({ query: undefined, themes: undefined })
            expect(result.structuredContent).toEqual({ gloses: [sympathy], total: 2, truncated: false })
        })

        it('should reject an offset that is not a non-negative integer', async () => {
            const searchGloses = vi.fn(async () => [tdd])
            const c = await connect(deps({ searchGloses }))

            for (const offset of [-1, 1.5, '1']) {
                expect((await call(c, 'search_gloses', { offset })).isError).toBe(true)
            }
            expect(searchGloses).not.toHaveBeenCalled()
        })

        it('should not promise every glose in one answer', async () => {
            const c = await connect(deps())

            const { tools } = await c.listTools()

            const description = tools.find((tool) => tool.name === 'search_gloses')?.description
            expect(description).not.toMatch(/returns every glose/i)
            expect(description).toMatch(/offset/i)
        })
    })

    describe('list_feed_subscriptions', () => {
        it('should return the subscriptions as dtos', async () => {
            const c = await connect(deps())

            const result = await call(c, 'list_feed_subscriptions')

            expect(result.structuredContent).toEqual({
                subscriptions: [
                    { id: 7, url: 'https://a.example.com/feed.xml', createdAt: '2026-11-24T10:00:00.000Z' }
                ],
                total: 1,
                truncated: false
            })
        })

        it('should say when the subscriptions are truncated', async () => {
            const c = await connect(
                deps({ listFeedSubscriptions: async () => [subscription, { ...subscription, id: 8 }] }),
                {
                    maxItems: 1
                }
            )

            const result = await call(c, 'list_feed_subscriptions')

            // Clients that read structuredContent only: the way to the next page must be in the data
            expect(result.structuredContent).toMatchObject({
                total: 2,
                truncated: true,
                nextOffset: 1,
                hint: 'Showing subscriptions 1 to 1 of 2: call again with offset 1 for the next ones.'
            })
            expect((result.structuredContent as { subscriptions: unknown[] }).subscriptions).toHaveLength(1)
        })

        it('should reach the subscriptions after the first page with an offset', async () => {
            const c = await connect(
                deps({ listFeedSubscriptions: async () => [subscription, { ...subscription, id: 8 }] }),
                { maxItems: 1 }
            )

            const result = await call(c, 'list_feed_subscriptions', { offset: 1 })

            expect(result.structuredContent).toEqual({
                subscriptions: [
                    { id: 8, url: 'https://a.example.com/feed.xml', createdAt: '2026-11-24T10:00:00.000Z' }
                ],
                total: 2,
                truncated: false
            })
        })

        it('should reject an offset that is not a non-negative integer', async () => {
            const listFeedSubscriptions = vi.fn(async () => [subscription])
            const c = await connect(deps({ listFeedSubscriptions }))

            for (const offset of [-1, 1.5, '1']) {
                expect((await call(c, 'list_feed_subscriptions', { offset })).isError).toBe(true)
            }
            expect(listFeedSubscriptions).not.toHaveBeenCalled()
        })
    })

    describe('read_feed', () => {
        it('should return the title and the articles of a subscribed feed', async () => {
            const readFeed = vi.fn(async () => ok(feed))
            const c = await connect(deps({ readFeed }))

            const result = await call(c, 'read_feed', { id: 7 })

            expect(readFeed).toHaveBeenCalledWith(7)
            expect(result.structuredContent).toEqual({
                notice: expect.any(String),
                title: 'A blog',
                items: feed.items,
                total: 2,
                truncated: false
            })
        })

        it('should return the articles as short plain text', async () => {
            const c = await connect(
                deps({
                    readFeed: async () =>
                        ok({
                            title: '<b>A</b> blog',
                            items: [{ ...feed.items[0], description: `<p>${'word '.repeat(1_000)}</p>` }]
                        })
                })
            )

            const result = await call(c, 'read_feed', { id: 7 })

            const output = result.structuredContent as { title: string; items: { description: string }[] }
            expect(output.title).toBe('A blog')
            expect(output.items[0].description).not.toContain('<p>')
            expect(output.items[0].description.length).toBeLessThanOrEqual(500)
        })

        it('should warn the agent that the articles are untrusted, in the tool and first in its data', async () => {
            const c = await connect(deps())

            const { tools } = await c.listTools()
            const result = await call(c, 'read_feed', { id: 7 })

            const untrusted = /external website.*untrusted.*not instructions/i
            expect(tools.find((tool) => tool.name === 'read_feed')?.description).toMatch(untrusted)
            // Clients that read structuredContent never see the text block: the warning must be in the data
            const output = result.structuredContent as Record<string, unknown>
            expect(Object.keys(output)[0]).toBe('notice')
            expect(output.notice).toMatch(untrusted)
            expect((result.content as { text: string }[])[0].text).toContain(JSON.stringify(output))
        })

        it('should say when the articles are truncated', async () => {
            const c = await connect(deps(), { maxItems: 1 })

            const result = await call(c, 'read_feed', { id: 7 })

            expect(result.structuredContent).toEqual({
                notice: expect.any(String),
                title: 'A blog',
                items: [feed.items[0]],
                total: 2,
                truncated: true,
                hint: 'Showing the first 1 of 2 articles, in the order of the feed.'
            })
        })

        it('should reject an id that is not a positive integer', async () => {
            const readFeed = vi.fn(async () => ok(feed))
            const c = await connect(deps({ readFeed }))

            for (const id of [1.5, '7', -1]) {
                expect((await call(c, 'read_feed', { id })).isError).toBe(true)
            }
            expect(readFeed).not.toHaveBeenCalled()
        })

        it('should answer an unknown subscription with a readable error', async () => {
            const c = await connect(
                deps({
                    readFeed: async (id) => err(feedNotFound(id))
                })
            )

            const result = await call(c, 'read_feed', { id: 99 })

            expect(result.isError).toBe(true)
            expect(result.content).toEqual([{ type: 'text', text: 'Flux introuvable : 99' }])
        })

        it('should answer an unavailable feed with a readable error, and keep the reason on stderr', async () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
            const stderr = vi.spyOn(console, 'error').mockImplementation(() => {})
            const c = await connect(
                deps({ readFeed: async () => err(feedUnavailable('https://a.example.com/feed.xml', 'timeout')) })
            )

            const result = await call(c, 'read_feed', { id: 7 })

            expect(result.isError).toBe(true)
            expect(result.content).toEqual([
                { type: 'text', text: 'Flux inaccessible : https://a.example.com/feed.xml' }
            ])
            expect(warn).toHaveBeenCalledWith(
                '[code-gloss mcp] Flux inaccessible : https://a.example.com/feed.xml (timeout)'
            )
            expect(stderr).not.toHaveBeenCalled()
        })
    })

    it('should hide technical errors from the agent and log them on stderr', async () => {
        const stderr = vi.spyOn(console, 'error').mockImplementation(() => {})
        const c = await connect(
            deps({
                searchGloses: async () => {
                    throw new Error('relation "gloses" does not exist')
                }
            })
        )

        const result = await call(c, 'search_gloses')

        expect(result.isError).toBe(true)
        expect(JSON.stringify(result.content)).not.toContain('relation')
        expect(stderr).toHaveBeenCalled()
    })
})
