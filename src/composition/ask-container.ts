import Anthropic from '@anthropic-ai/sdk'
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { createMcpServer } from '@/src/adapters/mcp/create-mcp-server'
import { askController } from '@/src/adapters/api/ask-controller'
import { createMcpDeps } from '@/src/composition/container'
import { askGloses } from '@/src/core/usecases/gloses/ask-gloses'
import { claudeGlossaryAssistant } from '@/src/infrastructure/claude/claude-glossary-assistant'

// Kept apart from container.ts: only /api/ask loads the MCP and Claude SDKs

let mcpConnection: Promise<Client> | undefined

const connectMcp = async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    await createMcpServer(createMcpDeps()).connect(serverTransport)
    const client = new Client({ name: 'code-gloss-ask', version: '1.0.0' })
    await client.connect(clientTransport)
    return client
}

// One connection for the life of the server; a failed one is forgotten so the next question retries
const sharedMcp = () => {
    //TODO Manage error properly
    mcpConnection ??= connectMcp().catch((error) => {
        mcpConnection = undefined
        throw error
    })
    return mcpConnection
}

export const createAskDeps = async () => ({
    askGloses: askGloses({
        glossaryAssistant: claudeGlossaryAssistant({ anthropic: new Anthropic(), mcp: await sharedMcp() })
    })
})

// Connects when a question comes: a failed connection then becomes a logged 500 inside the controller
export const askContainer = {
    askController: askController({
        askGloses: async (question) => (await createAskDeps()).askGloses(question)
    })
}
