import { describe, expect, it } from 'vitest'
import { listPeople } from '@/src/core/usecases/people/list-people'
import { aPerson, inMemoryPersonRepository } from '@/__tests__/fakes/in-memory-person-repository'

describe('listPeople', () => {
    it('should return every person of the repository, in its order', async () => {
        const ada = aPerson({ id: 1, firstName: 'Ada' })
        const grace = aPerson({ id: 2, firstName: 'Grace' })
        const personRepository = inMemoryPersonRepository([ada, grace])

        expect(await listPeople({ personRepository })()).toEqual([ada, grace])
    })

    it('should return an empty list when there is nobody', async () => {
        expect(await listPeople({ personRepository: inMemoryPersonRepository() })()).toEqual([])
    })
})
