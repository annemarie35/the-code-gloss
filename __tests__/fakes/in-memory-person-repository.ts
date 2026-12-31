import { Person } from '@/src/core/domain/person/Person'
import { PersonRepository } from '@/src/core/ports/person-repository'

export const inMemoryPersonRepository = (initial: Person[] = []): PersonRepository => {
    let people = initial.map((person) => ({ ...person }))
    let nextId = people.reduce((max, person) => Math.max(max, person.id), 0) + 1
    return {
        async findAll() {
            return people.map((person) => ({ ...person }))
        },
        async save(person) {
            const saved = { ...person, id: nextId++ }
            people.push(saved)
            return { ...saved }
        },
        async delete(id) {
            people = people.filter((person) => person.id !== id)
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
    themes: ['COMPUTER_SCIENCE'],
    createdAt: new Date('2026-11-24T10:00:00.000Z'),
    ...overrides
})
