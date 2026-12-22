import type { NextApiRequest, NextApiResponse } from 'next'
import { rateLimit, getIp } from '@/src/infrastructure/http/rate-limiter'
import { isSameOrigin } from '@/src/infrastructure/http/origin-check'
import { isReadOnly, READ_ONLY_RESPONSE } from '@/src/infrastructure/http/read-only'
import { container } from '@/src/composition/container'

const GET_LIMIT = 60
const ADD_LIMIT = 10
const DELETE_LIMIT = 30
const WINDOW_MS = 60_000

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    const ip = getIp(req)

    if (req.method === 'POST') {
        if (isReadOnly()) {
            return res.status(403).json(READ_ONLY_RESPONSE)
        }
        if (!isSameOrigin(req.headers)) {
            return res.status(403).json({ error: 'Forbidden' })
        }
        if (!rateLimit(`${ip}:quote-add`, ADD_LIMIT, WINDOW_MS)) {
            return res
                .status(429)
                .json({ error: 'Trop de citations ajoutées, réessaie dans une minute', code: 'too-many-quotes' })
        }
        return container.quotesController.add(req, res)
    }

    if (req.method === 'DELETE') {
        if (isReadOnly()) {
            return res.status(403).json(READ_ONLY_RESPONSE)
        }
        if (!isSameOrigin(req.headers)) {
            return res.status(403).json({ error: 'Forbidden' })
        }
        if (!rateLimit(`${ip}:quote-delete`, DELETE_LIMIT, WINDOW_MS)) {
            return res
                .status(429)
                .json({ error: 'Trop de suppressions, réessaie dans une minute', code: 'too-many-deletions' })
        }
        return container.quotesController.delete(req, res)
    }

    if (req.method === 'GET') {
        if (!rateLimit(ip, GET_LIMIT, WINDOW_MS)) {
            return res
                .status(429)
                .json({ error: 'Trop de lectures des citations, réessaie dans une minute', code: 'too-many-reads' })
        }
        return container.quotesController.list(req, res)
    }

    res.setHeader('Allow', 'GET, POST, DELETE')
    return res.status(405).json({ error: 'Method Not Allowed' })
}
