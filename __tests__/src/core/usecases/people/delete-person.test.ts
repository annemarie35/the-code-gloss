import { describe, expect, it } from 'vitest'
import { deletePerson } from '@/src/core/usecases/people/delete-person'
import { aPerson, inMemoryPersonRepository } from '@/__tests__/fakes/in-memory-person-repository'

describe('deletePerson', () => {
    const ada = aPerson({ id: 1, firstName: 'Ada' })
    const grace = aPerson({ id: 2, firstName: 'Grace' })

    it('should delete the person with this id, and nobody else', async () => {
        const personRepository = inMemoryPersonRepository([ada, grace])

        await deletePerson({ personRepository })(1)

        expect(await personRepository.findAll()).toEqual([grace])
    })

    it('should change nothing when nobody has this id', async () => {
        const personRepository = inMemoryPersonRepository([ada, grace])

        await deletePerson({ personRepository })(3)

        expect(await personRepository.findAll()).toEqual([ada, grace])
    })
})
