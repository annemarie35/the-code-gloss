// @vitest-environment node
import Anthropic from '@anthropic-ai/sdk'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Server } from 'http'
import type { AddressInfo } from 'net'
import { createClaudeServer } from '@/integration-tests/support/claude-server'
import { claudeRevisionSheetWriter } from '@/src/infrastructure/claude/claude-revision-sheet-writer'
import { ok } from '@/src/core/shared/result'
import { aGlose } from '@/__tests__/fakes/in-memory-glose-repository'

describe('createClaudeServer', () => {
    let server: Server
    let baseURL: string

    beforeAll(async () => {
        server = createClaudeServer()
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
        baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    })

    afterAll(async () => {
        await new Promise((resolve) => server.close(resolve))
    })

    const writer = () =>
        claudeRevisionSheetWriter({ anthropic: new Anthropic({ apiKey: 'e2e-fake-key', baseURL, maxRetries: 0 }) })

    it.each([
        ['fr', 'Fiche de test (fr) : DDD'],
        ['en', 'Fiche de test (en) : DDD']
    ] as const)(
        'should answer the request of the real writer with a sheet naming the glose and the language %s',
        async (language, sheet) => {
            expect(await writer().write(aGlose({ title: 'DDD' }), language)).toEqual(ok(sheet))
        }
    )

    it('should refuse to write the sheet of a glose whose title asks for a refusal', async () => {
        expect(await writer().write(aGlose({ title: 'Glose [refusal]' }), 'fr')).toMatchObject({
            ok: false,
            error: { kind: 'assistant-unavailable', reason: 'refusal cyber' }
        })
    })

    it('should answer 404 for any other path or method', async () => {
        expect((await fetch(`${baseURL}/v1/models`)).status).toBe(404)
        expect((await fetch(`${baseURL}/v1/messages`)).status).toBe(404)
    })
})
