import { PersonRepository } from '@/src/core/ports/person-repository'

type Deps = { personRepository: PersonRepository }

export const deletePerson =
    ({ personRepository }: Deps) =>
    async (id: number): Promise<void> => {
        await personRepository.delete(id)
    }
