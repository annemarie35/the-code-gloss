import http from 'http'
import { pathToFileURL } from 'url'

export const CLAUDE_SERVER_PORT = 4200

const REFUSAL_MARK = '[refusal]'

type MessagesRequest = { messages?: { content?: unknown }[] }

const promptOf = (body: string): string => {
    try {
        const content = (JSON.parse(body) as MessagesRequest).messages?.[0]?.content
        return typeof content === 'string' ? content : ''
    } catch {
        return ''
    }
}

const message = (content: unknown[], stop_reason: string, stop_details: unknown = null) => ({
    id: 'msg_e2e',
    type: 'message',
    role: 'assistant',
    model: 'claude-opus-5-5',
    content,
    stop_reason,
    stop_details,
    usage: { input_tokens: 0, output_tokens: 0 }
})

const replyTo = (prompt: string) => {
    const title = /Titre \/ Title: (.*)/.exec(prompt)?.[1] ?? ''
    if (title.includes(REFUSAL_MARK)) return message([], 'refusal', { type: 'refusal', category: 'cyber' })
    const language = prompt.includes('Write the sheet in English.') ? 'en' : 'fr'
    return message([{ type: 'text', text: `Fiche de test (${language}) : ${title}` }], 'end_turn')
}

export const createClaudeServer = () =>
    http.createServer((request, response) => {
        if (request.method !== 'POST' || request.url !== '/v1/messages') {
            response.writeHead(404).end()
            return
        }
        let body = ''
        request.on('data', (chunk) => (body += chunk))
        request.on('end', () => {
            response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(replyTo(promptOf(body))))
        })
    })

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    createClaudeServer().listen(CLAUDE_SERVER_PORT, '127.0.0.1', () =>
        console.log(`Claude server on http://127.0.0.1:${CLAUDE_SERVER_PORT}`)
    )
}
