import { describe, expect, it } from 'vitest'
import { addPerson } from '@/src/core/usecases/people/add-person'
import { invalidPerson } from '@/src/core/domain/person/person-errors'
import { err, ok } from '@/src/core/shared/result'
import { aPerson, inMemoryPersonRepository } from '@/__tests__/fakes/in-memory-person-repository'
import { fixedClock } from '@/__tests__/fakes/fixed-clock'

const NOW = new Date('2026-12-08T10:00:00.000Z')
const ada = aPerson({ id: 1 })
const graceInput = {
    firstName: ' Grace ',
    lastName: 'Hopper',
    tags: 'Compiler',
    yearOfBirth: 1906,
    themes: ['COMPUTER_SCIENCE']
}

describe('addPerson', () => {
    it('should save the person with the date of the clock, and return it with its id', async () => {
        const personRepository = inMemoryPersonRepository([ada])

        const result = await addPerson({ personRepository, clock: fixedClock(NOW) })(graceInput)

        const grace = {
            id: 2,
            firstName: 'Grace',
            lastName: 'Hopper',
            nickname: null,
            blogUrl: null,
            linkedinUrl: null,
            biography: null,
            yearOfBirth: 1906,
            tags: 'Compiler',
            themes: ['COMPUTER_SCIENCE'],
            createdAt: NOW
        }
        expect(result).toEqual(ok(grace))
        expect(await personRepository.findAll()).toEqual([ada, grace])
    })

    it('should return the error of an invalid person, without saving it', async () => {
        const personRepository = inMemoryPersonRepository([ada])

        const result = await addPerson({ personRepository, clock: fixedClock(NOW) })({ ...graceInput, firstName: '' })

        expect(result).toEqual(err(invalidPerson('Le prénom est obligatoire')))
        expect(await personRepository.findAll()).toEqual([ada])
    })
})
