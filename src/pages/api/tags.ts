import type { NextApiRequest, NextApiResponse } from 'next'
import { rateLimit, getIp } from '@/src/infrastructure/http/rate-limiter'
import { container } from '@/src/composition/container'

const GET_LIMIT = 60
const WINDOW_MS = 60_000

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method === 'GET') {
        if (!rateLimit(getIp(req), GET_LIMIT, WINDOW_MS)) {
            return res
                .status(429)
                .json({ error: 'Trop de lectures des tags, réessaie dans une minute', code: 'too-many-reads' })
        }
        return container.tagsController.list(req, res)
    }

    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method Not Allowed' })
}
