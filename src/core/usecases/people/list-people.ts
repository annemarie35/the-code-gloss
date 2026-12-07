import { Person } from '@/src/core/domain/person/Person'
import { PersonRepository } from '@/src/core/ports/person-repository'

type Deps = { personRepository: PersonRepository }

export const listPeople =
    ({ personRepository }: Deps) =>
    async (): Promise<Person[]> =>
        personRepository.findAll()
