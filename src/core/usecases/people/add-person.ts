import { createPerson, PersonInput } from '@/src/core/domain/person/NewPerson'
import { Person } from '@/src/core/domain/person/Person'
import { InvalidPerson } from '@/src/core/domain/person/person-errors'
import { Clock } from '@/src/core/ports/clock'
import { PersonRepository } from '@/src/core/ports/person-repository'
import { ok, Result } from '@/src/core/shared/result'

type Deps = { personRepository: PersonRepository; clock: Clock }

export const addPerson =
    ({ personRepository, clock }: Deps) =>
    async (input: PersonInput): Promise<Result<Person, InvalidPerson>> => {
        const created = createPerson(input, clock.now())
        if (!created.ok) return created

        return ok(await personRepository.save(created.value))
    }
