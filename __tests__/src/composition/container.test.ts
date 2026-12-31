import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { container, createMcpDeps, gloseRepository } from '@/src/composition/container'

vi.mock('pg')
// The routes import this module: it must not load the MCP SDK
vi.mock('@modelcontextprotocol/server', () => {
    throw new Error('the container must not load the MCP SDK')
})
vi.mock('@anthropic-ai/sdk', () => {
    throw new Error('the container must not load the Claude SDK')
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

    it('should expose a gloses controller wired with its use cases', () => {
        expect(container.glosesController).toEqual({
            list: expect.any(Function),
            rss: expect.any(Function),
            add: expect.any(Function)
        })
    })

    it('should expose a people controller wired with its use cases', () => {
        expect(container.peopleController).toEqual({
            list: expect.any(Function),
            add: expect.any(Function),
            delete: expect.any(Function)
        })
    })

    it('should expose a quotes controller wired with its use cases', () => {
        expect(container.quotesController).toEqual({
            list: expect.any(Function),
            add: expect.any(Function),
            delete: expect.any(Function)
        })
    })

    it('should expose a tags controller wired with its use case', () => {
        expect(container.tagsController).toEqual({
            list: expect.any(Function)
        })
    })

    it('should expose a books controller wired with its use cases', () => {
        expect(container.booksController).toEqual({
            lookUp: expect.any(Function),
            list: expect.any(Function),
            add: expect.any(Function),
            update: expect.any(Function),
            delete: expect.any(Function),
            cover: expect.any(Function)
        })
    })

    it('should expose a food controller wired with its use cases', () => {
        expect(container.foodController).toEqual({
            list: expect.any(Function),
            add: expect.any(Function),
            update: expect.any(Function),
            delete: expect.any(Function),
            thumbnail: expect.any(Function)
        })
    })
})

describe('gloseRepository', () => {
    it('should share the glose repository of the routes with the containers of the heavy SDKs', () => {
        expect(gloseRepository).toEqual({
            findAll: expect.any(Function),
            findById: expect.any(Function),
            save: expect.any(Function)
        })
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

type ReaderOptions = { isAllowedAddress?: (ip: string) => boolean }
type WiredReadFeed = { feedReader: { options: ReaderOptions } }

const loadWiring = async () => {
    vi.doMock('@/src/infrastructure/rss/http-feed-reader', () => ({
        httpFeedReader: (options: ReaderOptions = {}) => ({ read: vi.fn(), options })
    }))
    vi.doMock('@/src/core/usecases/feeds/read-feed', () => ({ readFeed: (deps: unknown) => deps }))
    vi.doMock('@/src/adapters/api/feeds-controller', () => ({ feedsController: (useCases: unknown) => useCases }))
    const wiring = await import('@/src/composition/container')
    return {
        routes: (wiring.container.feedsController as unknown as { readFeed: WiredReadFeed }).readFeed.feedReader,
        mcp: (wiring.createMcpDeps().readFeed as unknown as WiredReadFeed).feedReader
    }
}

describe('feed readers', () => {
    beforeEach(() => {
        vi.resetModules()
        vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.unstubAllEnvs()
        vi.doUnmock('@/src/infrastructure/rss/http-feed-reader')
        vi.doUnmock('@/src/core/usecases/feeds/read-feed')
        vi.doUnmock('@/src/adapters/api/feeds-controller')
        vi.restoreAllMocks()
    })

    it('should let only the feeds routes reach the listed addresses, the mcp server keeping the public address rule', async () => {
        vi.stubEnv('FEED_READER_ALLOWED_ADDRESSES', '127.0.0.1')

        const { routes, mcp } = await loadWiring()

        expect(routes.options.isAllowedAddress?.('127.0.0.1')).toBe(true)
        expect(mcp.options).toEqual({})
    })

    it('should warn at startup when addresses are listed', async () => {
        vi.stubEnv('FEED_READER_ALLOWED_ADDRESSES', '127.0.0.1')

        await loadWiring()

        expect(console.warn).toHaveBeenCalledWith(
            expect.stringContaining('SSRF allowlist active for the feeds, food and books routes: 127.0.0.1')
        )
    })

    it('should not warn when no address is listed', async () => {
        vi.stubEnv('FEED_READER_ALLOWED_ADDRESSES', '')

        const { routes } = await loadWiring()

        expect(console.warn).not.toHaveBeenCalled()
        expect(routes.options.isAllowedAddress?.('127.0.0.1')).toBe(false)
    })
})

type FetcherOptions = { isAllowedAddress?: (ip: string) => boolean }
type WiredFood = { addFood: { thumbnailFetcher: { options: FetcherOptions } } }

const loadFoodWiring = async () => {
    vi.doMock('@/src/infrastructure/thumbnail/http-thumbnail-fetcher', () => ({
        httpThumbnailFetcher: (options: FetcherOptions = {}) => ({ fetch: vi.fn(), options })
    }))
    vi.doMock('@/src/core/usecases/food/add-food', () => ({ addFood: (deps: unknown) => deps }))
    vi.doMock('@/src/adapters/api/food-controller', () => ({ foodController: (useCases: unknown) => useCases }))
    const wiring = await import('@/src/composition/container')
    return (wiring.container.foodController as unknown as WiredFood).addFood.thumbnailFetcher
}

describe('thumbnail fetcher', () => {
    beforeEach(() => {
        vi.resetModules()
        vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.unstubAllEnvs()
        vi.doUnmock('@/src/infrastructure/thumbnail/http-thumbnail-fetcher')
        vi.doUnmock('@/src/core/usecases/food/add-food')
        vi.doUnmock('@/src/adapters/api/food-controller')
        vi.restoreAllMocks()
    })

    it('should reach the addresses listed for the feeds routes', async () => {
        vi.stubEnv('FEED_READER_ALLOWED_ADDRESSES', '127.0.0.1')

        const fetcher = await loadFoodWiring()

        expect(fetcher.options.isAllowedAddress?.('127.0.0.1')).toBe(true)
        expect(fetcher.options.isAllowedAddress?.('10.0.0.5')).toBe(false)
    })

    it('should keep the public address rule when no address is listed', async () => {
        vi.stubEnv('FEED_READER_ALLOWED_ADDRESSES', '')

        const fetcher = await loadFoodWiring()

        expect(fetcher.options.isAllowedAddress?.('127.0.0.1')).toBe(false)
        expect(fetcher.options.isAllowedAddress?.('93.184.215.14')).toBe(true)
    })
})
