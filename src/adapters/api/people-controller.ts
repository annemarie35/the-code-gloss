import type { NextApiRequest, NextApiResponse } from 'next'
import { Person } from '@/src/core/domain/person/Person'
import { toPersonDto } from '@/src/adapters/presenters/person-presenter'
import { orInternalError } from '@/src/adapters/api/or-internal-error'

type Deps = { listPeople: () => Promise<Person[]> }

const LOG_PREFIX = '[code-gloss people-controller]'

export const peopleController = ({ listPeople }: Deps) => ({
    list: (_req: NextApiRequest, res: NextApiResponse) =>
        orInternalError(res, LOG_PREFIX, async () => {
            const people = await listPeople()
            return res.status(200).json({ message: 'Voici vos personnes', people: people.map(toPersonDto) })
        })
})
