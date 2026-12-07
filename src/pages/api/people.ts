import type { NextApiRequest, NextApiResponse } from 'next'
import { addPerson } from '@/src/core/domain/usecases/add-person.ts'
import { rateLimit, getIp } from '@/src/lib/rate-limiter'
import { isSameOrigin } from '@/src/infrastructure/http/origin-check'
import { isReadOnly, READ_ONLY_RESPONSE } from '@/src/infrastructure/http/read-only'
import { container } from '@/src/composition/container'

const GET_LIMIT = 60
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

        await addPerson(JSON.parse(req.body))
        return res.status(201).json({ message: 'Personne ajoutée avec succès' })
    }

    if (req.method === 'DELETE') {
        if (isReadOnly()) {
            return res.status(403).json(READ_ONLY_RESPONSE)
        }
        if (!isSameOrigin(req.headers)) {
            return res.status(403).json({ error: 'Forbidden' })
        }
        if (!rateLimit(`${ip}:person-delete`, DELETE_LIMIT, WINDOW_MS)) {
            return res
                .status(429)
                .json({ error: 'Trop de suppressions, réessaie dans une minute', code: 'too-many-deletions' })
        }
        return container.peopleController.delete(req, res)
    }

    if (req.method === 'GET') {
        if (!rateLimit(ip, GET_LIMIT, WINDOW_MS)) {
            return res
                .status(429)
                .json({ error: 'Trop de lectures des personnes, réessaie dans une minute', code: 'too-many-reads' })
        }
        return container.peopleController.list(req, res)
    }

    res.setHeader('Allow', 'GET, POST, DELETE')
    return res.status(405).json({ error: 'Method Not Allowed' })
}
