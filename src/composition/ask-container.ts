import Anthropic from '@anthropic-ai/sdk'
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { createMcpServer } from '@/src/adapters/mcp/create-mcp-server'
import { askController } from '@/src/adapters/api/ask-controller'
import { createMcpDeps } from '@/src/composition/container'
import { askGloses } from '@/src/core/usecases/gloses/ask-gloses'
import { claudeGlossaryAssistant } from '@/src/infrastructure/claude/claude-glossary-assistant'

// Kept apart from container.ts: only /api/ask loads the MCP and Claude SDKs

type AskDeps = { askGloses: ReturnType<typeof askGloses> }

let askDeps: Promise<AskDeps> | undefined

const connectMcp = async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    await createMcpServer(createMcpDeps()).connect(serverTransport)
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
    //TODO Manage error properly
    askDeps ??= buildAskDeps().catch((error) => {
        askDeps = undefined
        throw error
    })
    return askDeps
}

// Connects when a question comes: a failed connection then becomes a logged 500 inside the controller
export const askContainer = {
    askController: askController({
        askGloses: async (question) => (await createAskDeps()).askGloses(question)
    })
}
