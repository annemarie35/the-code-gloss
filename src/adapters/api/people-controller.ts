import type { NextApiRequest, NextApiResponse } from 'next'
import * as z from 'zod/v4'
import { PersonInput } from '@/src/core/domain/person/NewPerson'
import { Person } from '@/src/core/domain/person/Person'
import { PersonError } from '@/src/core/domain/person/person-errors'
import { Result } from '@/src/core/shared/result'
import { toPersonDto } from '@/src/adapters/presenters/person-presenter'
import { orInternalError } from '@/src/adapters/api/or-internal-error'
import { parseBody } from '@/src/adapters/api/parse-body'
import { parseId } from '@/src/adapters/api/parse-id'
import { personErrorStatus } from '@/src/adapters/api/person-error-status'

type Deps = {
    listPeople: () => Promise<Person[]>
    addPerson: (input: PersonInput) => Promise<Result<Person, PersonError>>
    deletePerson: (id: number) => Promise<void>
}

const LOG_PREFIX = '[code-gloss people-controller]'

const personSchema = z.object({
    firstName: z.string().nullish(),
    lastName: z.string().nullish(),
    nickname: z.string().nullish(),
    blogUrl: z.string().nullish(),
    linkedinUrl: z.string().nullish(),
    biography: z.string().nullish(),
    yearOfBirth: z.number().nullish(),
    tags: z.string().nullish(),
    themes: z.array(z.string()).nullish()
})

export const peopleController = ({ listPeople, addPerson, deletePerson }: Deps) => ({
    list: (_req: NextApiRequest, res: NextApiResponse) =>
        orInternalError(res, LOG_PREFIX, async () => {
            const people = await listPeople()
            return res.status(200).json({ message: 'Voici vos personnes', people: people.map(toPersonDto) })
        }),

    add: (req: NextApiRequest, res: NextApiResponse) => {
        const input = parseBody(personSchema, req.body)
        if (!input.ok) return res.status(400).json({ error: input.error.message, code: input.error.kind })
        return orInternalError(res, LOG_PREFIX, async () => {
            const result = await addPerson(input.value)
            if (!result.ok) {
                return res
                    .status(personErrorStatus[result.error.kind])
                    .json({ error: result.error.message, code: result.error.kind })
            }
            return res.status(201).json({ message: 'Personne ajoutée avec succès', person: toPersonDto(result.value) })
        })
    },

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
