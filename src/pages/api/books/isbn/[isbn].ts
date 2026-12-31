import type { NextApiRequest, NextApiResponse } from 'next'
import { rateLimit, getIp } from '@/src/infrastructure/http/rate-limiter'
import { ENGLISH_READ_ONLY_RESPONSE, isReadOnly } from '@/src/infrastructure/http/read-only'
import { container } from '@/src/composition/container'

const LOOKUP_LIMIT = 10
const WINDOW_MS = 60_000

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET')
        return res.status(405).json({ error: 'Method Not Allowed' })
    }
    if (isReadOnly()) return res.status(403).json(ENGLISH_READ_ONLY_RESPONSE)
    if (!rateLimit(`${getIp(req)}:book-lookup`, LOOKUP_LIMIT, WINDOW_MS)) {
        return res.status(429).json({ error: 'Too many lookups, try again in a minute', code: 'too-many-lookups' })
    }
    return container.booksController.lookUp(req, res)
}
