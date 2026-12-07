import type { NextApiRequest, NextApiResponse } from 'next'
import { GloseInput } from '@/src/core/domain/glose/NewGlose'
import { GloseError } from '@/src/core/domain/glose/glose-errors'
import { GloseComplete } from '@/src/core/domain/models/Glose'
import { Result } from '@/src/core/shared/result'
import { toGloseDto } from '@/src/adapters/presenters/glose-presenter'
import { toGlosesRss } from '@/src/adapters/presenters/gloses-rss-presenter'
import { gloseErrorStatus } from '@/src/adapters/api/glose-error-status'
import { orInternalError } from '@/src/adapters/api/or-internal-error'

type Deps = {
    addGlose: (input: GloseInput) => Promise<Result<GloseComplete, GloseError>>
    listGloses: () => Promise<GloseComplete[]>
}

const LOG_PREFIX = '[code-gloss gloses-controller]'

export const glosesController = ({ addGlose, listGloses }: Deps) => ({
    list: (_req: NextApiRequest, res: NextApiResponse) =>
        orInternalError(res, LOG_PREFIX, async () => {
            const gloses = await listGloses()
            return res.status(200).json({ message: 'Voici vos gloses', gloses: gloses.map(toGloseDto) })
        }),

    rss: (_req: NextApiRequest, res: NextApiResponse) =>
        orInternalError(res, LOG_PREFIX, async () => {
            const feed = toGlosesRss(await listGloses())
            res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
            return res.status(200).send(feed)
        }),

    add: (req: NextApiRequest, res: NextApiResponse) => {
        const input = parseGloseInput(req.body)
        if (input === null) {
            return res
                .status(400)
                .json({ error: 'Le corps de la requête doit être un objet JSON', code: 'invalid-request' })
        }
        return orInternalError(res, LOG_PREFIX, async () => {
            const result = await addGlose(input)
            if (!result.ok) return gloseError(res, result.error)
            return res.status(201).json({ message: 'Glose ajoutée avec succès', glose: toGloseDto(result.value) })
        })
    }
})

const gloseError = (res: NextApiResponse, error: GloseError) =>
    res.status(gloseErrorStatus[error.kind]).json({ error: error.message, code: error.kind })

const parseGloseInput = (body: unknown): GloseInput | null => {
    let data: unknown = body
    if (typeof body === 'string') {
        try {
            data = JSON.parse(body)
        } catch {
            return null
        }
    }
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return null
    return data as GloseInput
}
