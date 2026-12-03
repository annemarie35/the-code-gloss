// @vitest-environment node
import Anthropic from '@anthropic-ai/sdk'
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { claudeGlossaryAssistant } from '@/src/infrastructure/claude/claude-glossary-assistant'
import { createMcpServer } from '@/src/adapters/mcp/create-mcp-server'
import { ok } from '@/src/core/shared/result'
import { GloseSearch } from '@/src/core/usecases/gloses/search-gloses'
import { aGlose } from '@/__tests__/fakes/in-memory-glose-repository'

const strangler = aGlose({
    id: 1,
    title: 'Strangler fig',
    description: 'Replace a legacy system piece by piece.',
    tags: 'legacy, refactoring'
})

type ScriptedReply = { status?: number; body: unknown }

const message = (content: unknown[], stop_reason: string, stop_details: unknown = null) => ({
    body: {
        id: 'msg_test',
        type: 'message',
        role: 'assistant',
        model: 'claude-opus-5-5',
        content,
        stop_reason,
        stop_details,
        usage: { input_tokens: 10, output_tokens: 10 }
    }
})

const toolUse = (input: Record<string, unknown>) =>
    message([{ type: 'tool_use', id: 'toolu_1', name: 'search_gloses', input }], 'tool_use')

const text = (answer: string) => message([{ type: 'text', text: answer }], 'end_turn')

// A real SDK client whose HTTP calls are answered from a script: the SDK's own tool runner drives the loop
const scriptedAnthropic = (replies: ScriptedReply[], { repeatLast = false } = {}) => {
    const requests: { body: Record<string, unknown>; headers: Headers }[] = []
    const fetch = async (_url: unknown, init?: RequestInit) => {
        requests.push({ body: JSON.parse(String(init?.body)), headers: new Headers(init?.headers) })
        const reply = repeatLast ? replies[Math.min(requests.length, replies.length) - 1] : replies[requests.length - 1]
        return new Response(JSON.stringify(reply.body), {
            status: reply.status ?? 200,
            headers: { 'content-type': 'application/json' }
        })
    }
    return { anthropic: new Anthropic({ apiKey: 'test-key', fetch, maxRetries: 0 }), requests }
}

let mcp: Client | undefined

const connectMcp = async (searchGloses: (search: GloseSearch) => Promise<ReturnType<typeof aGlose>[]>) => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    await createMcpServer({
        searchGloses,
        listFeedSubscriptions: async () => [],
        readFeed: async () => ok({ title: 'unused', items: [] })
    }).connect(serverTransport)
    mcp = new Client({ name: 'test-client', version: '1.0.0' })
    await mcp.connect(clientTransport)
    return mcp
}

afterEach(async () => {
    await mcp?.close()
    mcp = undefined
})

describe('claudeGlossaryAssistant', () => {
    it('should answer with the text of Claude after it searched the gloses through MCP', async () => {
        const searchGloses = vi.fn(async () => [strangler])
        const { anthropic, requests } = scriptedAnthropic([
            toolUse({ query: 'legacy' }),
            text('Your glose "Strangler fig" says to replace legacy code piece by piece.')
        ])
        const assistant = claudeGlossaryAssistant({ anthropic, mcp: await connectMcp(searchGloses) })

        const answer = await assistant.answer('What do my gloses say about legacy code?')

        expect(answer).toEqual(ok('Your glose "Strangler fig" says to replace legacy code piece by piece.'))
        expect(searchGloses).toHaveBeenCalledWith({ query: 'legacy', themes: undefined })
        expect(JSON.stringify(requests[1].body.messages)).toContain('Strangler fig')
    })

    it('should send the question with the search_gloses tool only, a cached system prompt and the cost guards', async () => {
        const { anthropic, requests } = scriptedAnthropic([text('No glose about that.')])
        const assistant = claudeGlossaryAssistant({ anthropic, mcp: await connectMcp(async () => []) })

        await assistant.answer('What about COBOL?')

        const { body, headers } = requests[0]
        expect(body.model).toBe('claude-opus-5-5')
        expect(body.max_tokens).toBeLessThanOrEqual(4000)
        expect(body.output_config).toEqual({ effort: 'low' })
        expect(body.fallbacks).toBe('default')
        expect(headers.get('anthropic-beta')).toContain('server-side-fallback-2026-07-01')
        expect((body.tools as { name: string }[]).map((tool) => tool.name)).toEqual(['search_gloses'])
        expect(body.system).toEqual([expect.objectContaining({ type: 'text', cache_control: { type: 'ephemeral' } })])
        expect(body.messages).toEqual([{ role: 'user', content: 'What about COBOL?' }])
    })

    it('should say it is unavailable when Claude refuses, with the category for the logs', async () => {
        const { anthropic } = scriptedAnthropic([
            message([], 'refusal', { type: 'refusal', category: 'cyber', explanation: null })
        ])
        const assistant = claudeGlossaryAssistant({ anthropic, mcp: await connectMcp(async () => []) })

        const answer = await assistant.answer('How do I break into a server?')

        expect(answer).toMatchObject({ ok: false, error: { kind: 'assistant-unavailable' } })
        expect(!answer.ok && answer.error.reason).toContain('refusal')
        expect(!answer.ok && answer.error.reason).toContain('cyber')
    })

    it('should say it is unavailable when Claude ends its turn without any text', async () => {
        const { anthropic } = scriptedAnthropic([message([{ type: 'text', text: '  ' }], 'end_turn')])
        const assistant = claudeGlossaryAssistant({ anthropic, mcp: await connectMcp(async () => []) })

        expect(await assistant.answer('What about TDD?')).toMatchObject({
            ok: false,
            error: { kind: 'assistant-unavailable', reason: 'empty answer' }
        })
    })

    it('should say it is unavailable when it still calls tools after the last allowed turn', async () => {
        const { anthropic, requests } = scriptedAnthropic([toolUse({ query: 'again' })], { repeatLast: true })
        const assistant = claudeGlossaryAssistant({ anthropic, mcp: await connectMcp(async () => []) })

        const answer = await assistant.answer('Loop forever')

        expect(requests).toHaveLength(5)
        expect(answer).toMatchObject({ ok: false, error: { kind: 'assistant-unavailable' } })
        expect(!answer.ok && answer.error.reason).toContain('tool_use')
    })

    it('should say it is unavailable when the API answers an error, with the status for the logs', async () => {
        const { anthropic } = scriptedAnthropic([
            { status: 529, body: { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } } }
        ])
        const assistant = claudeGlossaryAssistant({ anthropic, mcp: await connectMcp(async () => []) })

        const answer = await assistant.answer('What about TDD?')

        expect(answer).toMatchObject({ ok: false, error: { kind: 'assistant-unavailable' } })
        expect(!answer.ok && answer.error.reason).toContain('529')
    })

    it('should say it is unavailable when the API cannot be reached', async () => {
        const anthropic = new Anthropic({
            apiKey: 'test-key',
            maxRetries: 0,
            fetch: async () => {
                throw new TypeError('fetch failed')
            }
        })
        const assistant = claudeGlossaryAssistant({ anthropic, mcp: await connectMcp(async () => []) })

        expect(await assistant.answer('What about TDD?')).toMatchObject({
            ok: false,
            error: { kind: 'assistant-unavailable' }
        })
    })

    it('should say it is unavailable when the SDK fails outside an API error, such as a missing key', async () => {
        const { anthropic } = scriptedAnthropic([text('unused')])
        vi.spyOn(anthropic.beta.messages, 'toolRunner').mockImplementation(() => {
            throw new Error('Could not resolve authentication method')
        })
        const assistant = claudeGlossaryAssistant({ anthropic, mcp: await connectMcp(async () => []) })

        const answer = await assistant.answer('What about TDD?')

        expect(answer).toMatchObject({ ok: false, error: { kind: 'assistant-unavailable' } })
        expect(!answer.ok && answer.error.reason).toContain('Could not resolve authentication method')
    })

    it('should say it is unavailable when the MCP tools cannot be listed', async () => {
        const { anthropic, requests } = scriptedAnthropic([text('unused')])
        const brokenMcp = await connectMcp(async () => [])
        vi.spyOn(brokenMcp, 'listTools').mockRejectedValue(new Error('Not connected'))
        const assistant = claudeGlossaryAssistant({ anthropic, mcp: brokenMcp })

        expect(await assistant.answer('What about TDD?')).toMatchObject({
            ok: false,
            error: { kind: 'assistant-unavailable' }
        })
        expect(requests).toHaveLength(0)
    })

    it('should tell Claude that the tool failed, instead of passing the error as gloses', async () => {
        const { anthropic, requests } = scriptedAnthropic([toolUse({ query: 'legacy' }), text('The search failed.')])
        vi.spyOn(console, 'error').mockImplementation(() => {})
        const failingSearch = async () => {
            throw new Error('database down')
        }
        const assistant = claudeGlossaryAssistant({ anthropic, mcp: await connectMcp(failingSearch) })

        await assistant.answer('What about legacy code?')

        const toolResult = (requests[1].body.messages as { content: unknown }[])
            .flatMap((m) => (Array.isArray(m.content) ? m.content : []))
            .find((block: { type?: string }) => block.type === 'tool_result')
        expect(toolResult).toMatchObject({ type: 'tool_result', is_error: true })
        vi.restoreAllMocks()
    })

    it('should list the MCP tools once, then reuse them for the next questions', async () => {
        const { anthropic } = scriptedAnthropic([text('First.'), text('Second.')])
        const mcpClient = await connectMcp(async () => [])
        const listTools = vi.spyOn(mcpClient, 'listTools')
        const assistant = claudeGlossaryAssistant({ anthropic, mcp: mcpClient })

        await assistant.answer('First question?')
        await assistant.answer('Second question?')

        expect(listTools).toHaveBeenCalledTimes(1)
    })
})
