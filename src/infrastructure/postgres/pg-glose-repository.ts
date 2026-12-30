import type { QueryResultRow } from 'pg'
import { GloseComplete } from '@/src/core/domain/models/Glose'
import { isTheme } from '@/src/core/domain/theme/Theme'
import { GloseRepository } from '@/src/core/ports/glose-repository'
import type { PgPoolQuery } from '@/infra/database/connectionPool'
import INSERT_GLOSE, { SELECT_ALL_GLOSES_BY_ID, SELECT_GLOSE_BY_ID } from '@/infra/database/sql_queries'

export const pgGloseRepository = (query: PgPoolQuery, schema = 'public'): GloseRepository => ({
    async findAll() {
        const { rows } = await query(SELECT_ALL_GLOSES_BY_ID(schema), [])
        return rows.map(toGlose)
    },
    async findById(id) {
        const { rows } = await query(SELECT_GLOSE_BY_ID(schema), [id])
        return rows.length ? toGlose(rows[0]) : null
    },
    async save(glose) {
        const { rows } = await query(INSERT_GLOSE(schema), [
            glose.description,
            glose.title,
            glose.tags,
            glose.createdAt.toISOString(),
            glose.themes,
            glose.introductionYear
        ])
        return toGlose(rows[0])
    }
})

// No NOT NULL constraint on these columns, and pg returns timestamptz as a Date: map instead of casting
const toGlose = (row: QueryResultRow): GloseComplete => ({
    id: row.id as number,
    title: row.title ?? '',
    description: row.description ?? '',
    tags: row.tags ?? '',
    created_at: row.created_at ? new Date(row.created_at).toISOString() : '',
    themes: ((row.themes as unknown[] | null) ?? []).filter(isTheme),
    introduction_year: (row.introduction_year as number | null | undefined) ?? null
})
