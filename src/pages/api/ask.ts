import type { NextApiRequest, NextApiResponse } from 'next'
import { rateLimit, getIp } from '@/src/lib/rate-limiter'
import { isSameOrigin } from '@/src/infrastructure/http/origin-check'
import { askContainer } from '@/src/composition/ask-container'

// Every question spends API tokens: a tighter limit than the reads, on its own counter
const ASK_LIMIT = 5
const WINDOW_MS = 60_000

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST')
        return res.status(405).json({ error: 'Method Not Allowed' })
    }

    if (!isSameOrigin(req.headers)) {
        return res.status(403).json({ error: 'Forbidden' })
    }

    if (!rateLimit(`${getIp(req)}:ask`, ASK_LIMIT, WINDOW_MS)) {
        // A visitor can hit this limit in normal use: unlike the other guards, it gets a code the page can explain
        return res
            .status(429)
            .json({ error: 'Trop de questions, réessaie dans une minute', code: 'too-many-questions' })
    }

    return askContainer.askController.ask(req, res)
}
