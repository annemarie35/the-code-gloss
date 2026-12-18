// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMockApiResponse } from '@/__tests__/test-helpers.ts'

const claudeClients = vi.hoisted(() => ({ built: 0, failure: undefined as Error | undefined }))

vi.mock('pg')
vi.mock('@anthropic-ai/sdk', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@anthropic-ai/sdk')>()
    class WatchedAnthropic extends actual.default {
        constructor(...options: ConstructorParameters<typeof actual.default>) {
            if (claudeClients.failure) throw claudeClients.failure
            claudeClients.built++
            super(...options)
        }
    }
    return { ...actual, default: WatchedAnthropic }
})

beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key')
    claudeClients.built = 0
    claudeClients.failure = undefined
})

afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
})

describe('createRevisionSheetDeps', () => {
    it('should give the generateRevisionSheet use case', async () => {
        const { createRevisionSheetDeps } = await import('@/src/composition/revision-sheet-container')

        expect(createRevisionSheetDeps()).toEqual({ generateRevisionSheet: expect.any(Function) })
    })

    it('should build the use case and its Claude client once, then give them to every request', async () => {
        const { createRevisionSheetDeps } = await import('@/src/composition/revision-sheet-container')

        const first = createRevisionSheetDeps()
        const second = createRevisionSheetDeps()

        expect(second.generateRevisionSheet).toBe(first.generateRevisionSheet)
        expect(claudeClients.built).toBe(1)
    })

    it('should try to build them again after a failed build', async () => {
        claudeClients.failure = new Error('Could not resolve authentication method')
        const { createRevisionSheetDeps } = await import('@/src/composition/revision-sheet-container')

        expect(() => createRevisionSheetDeps()).toThrow('Could not resolve authentication method')
        claudeClients.failure = undefined
        expect(createRevisionSheetDeps()).toEqual({ generateRevisionSheet: expect.any(Function) })
    })
})

describe('revisionSheetContainer', () => {
    it('should expose a revision sheet controller that builds the Claude client only when a sheet is asked for', async () => {
        const { revisionSheetContainer } = await import('@/src/composition/revision-sheet-container')

        expect(revisionSheetContainer.revisionSheetController).toEqual({ generate: expect.any(Function) })
        expect(claudeClients.built).toBe(0)
    })

    it('should answer 502 assistant-unavailable when the dependencies cannot be built', async () => {
        claudeClients.failure = new Error('Could not resolve authentication method')
        vi.spyOn(console, 'warn').mockImplementation(() => {})
        const { revisionSheetContainer } = await import('@/src/composition/revision-sheet-container')
        const { res, json } = createMockApiResponse()

        // @ts-expect-error -- partial request and response mocks
        await revisionSheetContainer.revisionSheetController.generate({ query: { id: '7' }, body: '{}' }, res)

        expect(res.status).toHaveBeenCalledWith(502)
        expect(json).toHaveBeenCalledWith({
            error: "L'assistant ne peut pas répondre pour le moment",
            code: 'assistant-unavailable'
        })
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Could not resolve authentication method'))
    })
})
