import type { NextApiRequest, NextApiResponse } from 'next'
import { rateLimit, getIp } from '@/src/infrastructure/http/rate-limiter'
import { isSameOrigin } from '@/src/infrastructure/http/origin-check'
import { ENGLISH_READ_ONLY_RESPONSE, isReadOnly } from '@/src/infrastructure/http/read-only'
import { container } from '@/src/composition/container'

const WRITE_LIMIT = 10
const DELETE_LIMIT = 30
const WINDOW_MS = 60_000

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'PUT' && req.method !== 'DELETE') {
        res.setHeader('Allow', 'PUT, DELETE')
        return res.status(405).json({ error: 'Method Not Allowed' })
    }
    if (isReadOnly()) return res.status(403).json(ENGLISH_READ_ONLY_RESPONSE)
    if (!isSameOrigin(req.headers)) return res.status(403).json({ error: 'Forbidden' })
    const ip = getIp(req)

    if (req.method === 'PUT') {
        if (!rateLimit(`${ip}:book-write`, WRITE_LIMIT, WINDOW_MS)) {
            return res
                .status(429)
                .json({ error: 'Too many books added or updated, try again in a minute', code: 'too-many-books' })
        }
        return container.booksController.update(req, res)
    }

    if (!rateLimit(`${ip}:book-delete`, DELETE_LIMIT, WINDOW_MS)) {
        return res.status(429).json({ error: 'Too many deletions, try again in a minute', code: 'too-many-deletions' })
    }
    return container.booksController.delete(req, res)
}
