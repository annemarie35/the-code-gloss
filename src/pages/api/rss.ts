import type { NextApiRequest, NextApiResponse } from 'next'
import { rateLimit, getIp } from '@/src/infrastructure/http/rate-limiter'
import { container } from '@/src/composition/container'

const RSS_LIMIT = 30
const WINDOW_MS = 60_000

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!rateLimit(getIp(req), RSS_LIMIT, WINDOW_MS)) {
        return res.status(429).send('Too Many Requests')
    }
    return container.glosesController.rss(req, res)
}
