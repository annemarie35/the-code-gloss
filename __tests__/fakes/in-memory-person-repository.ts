import { Person } from '@/src/core/domain/person/Person'
import { PersonRepository } from '@/src/core/ports/person-repository'

export const inMemoryPersonRepository = (initial: Person[] = []): PersonRepository => {
    const people = initial.map((person) => ({ ...person }))
    return {
        async findAll() {
            return people.map((person) => ({ ...person }))
        }
    }
}

export const aPerson = (overrides: Partial<Person> = {}): Person => ({
    id: 1,
    firstName: 'Ada',
    lastName: 'Lovelace',
    nickname: 'ada_codes',
    blogUrl: 'https://ada.example.com/',
    linkedinUrl: 'https://linkedin.example.com/in/ada',
    biography: 'Wrote the first published program.',
    yearOfBirth: 1815,
    tags: 'Pioneer, Math',
    createdAt: new Date('2026-11-24T10:00:00.000Z'),
    ...overrides
})
