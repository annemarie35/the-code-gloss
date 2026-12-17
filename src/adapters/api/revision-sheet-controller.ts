import type { NextApiRequest, NextApiResponse } from 'next'
import * as z from 'zod/v4'
import { RevisionSheetError } from '@/src/core/domain/revision-sheet/revision-sheet-errors'
import { RevisionSheetRequest } from '@/src/core/usecases/gloses/generate-revision-sheet'
import { Result } from '@/src/core/shared/result'
import { orInternalError } from '@/src/adapters/api/or-internal-error'
import { parseBody } from '@/src/adapters/api/parse-body'
import { parseId } from '@/src/adapters/api/parse-id'
import { revisionSheetErrorStatus } from '@/src/adapters/api/revision-sheet-error-status'

type Deps = {
    generateRevisionSheet: (request: RevisionSheetRequest) => Promise<Result<string, RevisionSheetError>>
}

const LOG_PREFIX = '[code-gloss revision-sheet-controller]'

const revisionSheetSchema = z.object({ language: z.string().optional() })

export const revisionSheetController = ({ generateRevisionSheet }: Deps) => ({
    generate: (req: NextApiRequest, res: NextApiResponse) => {
        const id = parseId(req.query.id)
        if (id === null) {
            return res.status(400).json({ error: 'Identifiant de glose invalide', code: 'invalid-request' })
        }
        const body = parseBody(revisionSheetSchema, req.body)
        if (!body.ok) return res.status(400).json({ error: body.error.message, code: body.error.kind })

        return orInternalError(res, LOG_PREFIX, async () => {
            const result = await generateRevisionSheet({ id, language: body.value.language })
            if (!result.ok) return revisionSheetError(res, result.error)
            return res.status(200).json({ revisionSheet: result.value })
        })
    }
})

const revisionSheetError = (res: NextApiResponse, error: RevisionSheetError) => {
    if (error.kind === 'assistant-unavailable') console.warn(`${LOG_PREFIX} ${error.message} (${error.reason})`)
    return res.status(revisionSheetErrorStatus[error.kind]).json({ error: error.message, code: error.kind })
}
