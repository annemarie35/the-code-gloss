import type { NextApiRequest, NextApiResponse } from 'next'
import { rateLimit, getIp } from '@/src/infrastructure/http/rate-limiter'
import { isSameOrigin } from '@/src/infrastructure/http/origin-check'
import { ENGLISH_READ_ONLY_RESPONSE, isReadOnly } from '@/src/infrastructure/http/read-only'
import { container } from '@/src/composition/container'

const GET_LIMIT = 60
const WRITE_LIMIT = 10
const WINDOW_MS = 60_000

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    const ip = getIp(req)

    if (req.method === 'POST') {
        if (isReadOnly()) return res.status(403).json(ENGLISH_READ_ONLY_RESPONSE)
        if (!isSameOrigin(req.headers)) return res.status(403).json({ error: 'Forbidden' })
        if (!rateLimit(`${ip}:book-write`, WRITE_LIMIT, WINDOW_MS)) {
            return res
                .status(429)
                .json({ error: 'Too many books added or updated, try again in a minute', code: 'too-many-books' })
        }
        return container.booksController.add(req, res)
    }

    if (req.method === 'GET') {
        if (!rateLimit(ip, GET_LIMIT, WINDOW_MS)) {
            return res.status(429).json({ error: 'Too many reads, try again in a minute', code: 'too-many-reads' })
        }
        return container.booksController.list(req, res)
    }

    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method Not Allowed' })
}
