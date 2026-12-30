import type { NextApiRequest, NextApiResponse } from 'next'
import { TagCloud } from '@/src/core/domain/tag/TagCloud'
import { toTagCloudDto } from '@/src/adapters/presenters/tag-cloud-presenter'
import { orInternalError } from '@/src/adapters/api/or-internal-error'

type Deps = {
    countLabels: () => Promise<TagCloud>
}

const LOG_PREFIX = '[code-gloss tags-controller]'

export const tagsController = ({ countLabels }: Deps) => ({
    list: (_req: NextApiRequest, res: NextApiResponse) =>
        orInternalError(res, LOG_PREFIX, async () => {
            const cloud = await countLabels()
            return res.status(200).json({ message: 'Voici vos tags et vos thèmes', ...toTagCloudDto(cloud) })
        })
})
