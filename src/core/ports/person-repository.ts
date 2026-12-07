import { NewPerson } from '@/src/core/domain/person/NewPerson'
import { Person } from '@/src/core/domain/person/Person'

export interface PersonRepository {
    findAll(): Promise<Person[]>
    save(person: NewPerson): Promise<Person>
    delete(id: number): Promise<void>
}
