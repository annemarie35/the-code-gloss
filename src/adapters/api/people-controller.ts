import type { NextApiRequest, NextApiResponse } from 'next'
import { Person } from '@/src/core/domain/person/Person'
import { toPersonDto } from '@/src/adapters/presenters/person-presenter'
import { orInternalError } from '@/src/adapters/api/or-internal-error'
import { parseId } from '@/src/adapters/api/parse-id'

type Deps = {
    listPeople: () => Promise<Person[]>
    deletePerson: (id: number) => Promise<void>
}

const LOG_PREFIX = '[code-gloss people-controller]'

export const peopleController = ({ listPeople, deletePerson }: Deps) => ({
    list: (_req: NextApiRequest, res: NextApiResponse) =>
        orInternalError(res, LOG_PREFIX, async () => {
            const people = await listPeople()
            return res.status(200).json({ message: 'Voici vos personnes', people: people.map(toPersonDto) })
        }),

    delete: (req: NextApiRequest, res: NextApiResponse) => {
        const id = parseId(req.query.id)
        if (id === null) {
            return res.status(400).json({ error: 'Identifiant de personne invalide', code: 'invalid-request' })
        }
        return orInternalError(res, LOG_PREFIX, async () => {
            await deletePerson(id)
            return res.status(200).json({ message: 'Personne supprimée avec succès' })
        })
    }
})
