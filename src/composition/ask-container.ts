import Anthropic from '@anthropic-ai/sdk'
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { createMcpServer } from '@/src/adapters/mcp/create-mcp-server'
import { askController } from '@/src/adapters/api/ask-controller'
import { createMcpDeps } from '@/src/composition/container'
import { askGloses } from '@/src/core/usecases/gloses/ask-gloses'
import { assistantUnavailable } from '@/src/core/domain/question/question-errors'
import { err } from '@/src/core/shared/result'
import { claudeGlossaryAssistant } from '@/src/infrastructure/claude/claude-glossary-assistant'

// Kept apart from container.ts: only /api/ask loads the MCP and Claude SDKs

type AskDeps = { askGloses: ReturnType<typeof askGloses> }

let askDeps: Promise<AskDeps> | undefined

// Each glose sent back to Claude is paid for as input tokens: smaller pages than the 50 Claude Code gets
const MAX_GLOSES_PER_CALL = 20

const connectMcp = async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    await createMcpServer(createMcpDeps(), { maxItems: MAX_GLOSES_PER_CALL }).connect(serverTransport)
    const client = new Client({ name: 'code-gloss-ask', version: '1.0.0' })
    await client.connect(clientTransport)
    return client
}

const buildAskDeps = async (): Promise<AskDeps> => ({
    askGloses: askGloses({
        glossaryAssistant: claudeGlossaryAssistant({ anthropic: new Anthropic(), mcp: await connectMcp() })
    })
})

// Built once for the life of the server: one MCP connection, one Claude client, the tools listed once.
// A failed build is forgotten so the next question retries
export const createAskDeps = () => {
    askDeps ??= buildAskDeps().catch((error) => {
        askDeps = undefined
        throw error
    })
    return askDeps
}

// Connects when a question comes. A failed build is a failure of the assistant too: the visitor gets the
// same readable 502 as when Claude cannot answer, and the reason goes to the logs
export const askContainer = {
    askController: askController({
        askGloses: async (question) => {
            let deps: AskDeps
            try {
                deps = await createAskDeps()
            } catch (error) {
                return err(assistantUnavailable(error instanceof Error ? error.message : String(error)))
            }
            return deps.askGloses(question)
        }
    })
}
