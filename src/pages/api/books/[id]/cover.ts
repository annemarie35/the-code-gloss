import type { NextApiRequest, NextApiResponse } from 'next'
import { rateLimit, getIp } from '@/src/infrastructure/http/rate-limiter'
import { container } from '@/src/composition/container'

const COVER_LIMIT = 300
const WINDOW_MS = 60_000

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET')
        return res.status(405).json({ error: 'Method Not Allowed' })
    }
    if (!rateLimit(`${getIp(req)}:book-cover`, COVER_LIMIT, WINDOW_MS)) {
        return res.status(429).json({ error: 'Too many covers read, try again in a minute', code: 'too-many-reads' })
    }
    return container.booksController.cover(req, res)
}
