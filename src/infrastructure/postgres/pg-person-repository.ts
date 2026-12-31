import type { QueryResultRow } from 'pg'
import { Person } from '@/src/core/domain/person/Person'
import { isTheme } from '@/src/core/domain/theme/Theme'
import { PersonRepository } from '@/src/core/ports/person-repository'
import type { PgPoolQuery } from '@/infra/database/connectionPool'
import { DELETE_PERSON, INSERT_PERSON, SELECT_ALL_PEOPLE } from '@/infra/database/sql_queries'

export const pgPersonRepository = (query: PgPoolQuery, schema = 'public'): PersonRepository => ({
    async findAll() {
        const { rows } = await query(SELECT_ALL_PEOPLE(schema), [])
        return rows.map(toPerson)
    },
    async save(person) {
        const { rows } = await query(INSERT_PERSON(schema), [
            person.firstName,
            person.lastName,
            person.nickname,
            person.blogUrl,
            person.linkedinUrl,
            person.biography,
            person.yearOfBirth,
            person.tags,
            person.themes,
            person.createdAt.toISOString()
        ])
        return toPerson(rows[0])
    },
    async delete(id) {
        await query(DELETE_PERSON(schema), [id])
    }
})

const toPerson = (row: QueryResultRow): Person => ({
    id: row.id,
    firstName: row.first_name ?? '',
    lastName: row.last_name,
    nickname: row.nickname,
    blogUrl: row.blog_url,
    linkedinUrl: row.linkedin_url,
    biography: row.biography,
    yearOfBirth: row.year_of_birth,
    tags: row.tags,
    themes: ((row.themes as unknown[] | null) ?? []).filter(isTheme),
    createdAt: row.created_at
})
