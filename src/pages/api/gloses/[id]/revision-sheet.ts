import type { NextApiRequest, NextApiResponse } from 'next'
import { rateLimit, getIp } from '@/src/infrastructure/http/rate-limiter'
import { isSameOrigin } from '@/src/infrastructure/http/origin-check'
import { isReadOnly, READ_ONLY_RESPONSE } from '@/src/infrastructure/http/read-only'
import { revisionSheetContainer } from '@/src/composition/revision-sheet-container'

const REVISION_SHEET_LIMIT = 3
const WINDOW_MS = 60_000

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST')
        return res.status(405).json({ error: 'Method Not Allowed' })
    }

    if (isReadOnly()) {
        return res.status(403).json(READ_ONLY_RESPONSE)
    }

    if (!isSameOrigin(req.headers)) {
        return res.status(403).json({ error: 'Forbidden' })
    }

    if (!rateLimit(`${getIp(req)}:revision-sheet`, REVISION_SHEET_LIMIT, WINDOW_MS)) {
        return res
            .status(429)
            .json({ error: 'Trop de fiches de révision, réessaie dans une minute', code: 'too-many-revision-sheets' })
    }

    return revisionSheetContainer.revisionSheetController.generate(req, res)
}
