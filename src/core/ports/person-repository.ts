import { Person } from '@/src/core/domain/person/Person'

export interface PersonRepository {
    findAll(): Promise<Person[]>
}
