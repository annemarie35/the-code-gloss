import type { QueryResultRow } from 'pg'
import { LabelledItem } from '@/src/core/domain/tag/LabelledItem'
import { isTheme } from '@/src/core/domain/theme/Theme'
import { LabelledItemReader } from '@/src/core/ports/labelled-item-reader'
import type { PgPoolQuery } from '@/infra/database/connectionPool'
import { SELECT_ALL_LABELLED_ITEMS } from '@/infra/database/sql_queries'

export const pgLabelledItemReader = (query: PgPoolQuery, schema = 'public'): LabelledItemReader => ({
    async findAll() {
        const { rows } = await query(SELECT_ALL_LABELLED_ITEMS(schema), [])
        return rows.map(toLabelledItem)
    }
})

const toLabelledItem = (row: QueryResultRow): LabelledItem => ({
    kind: row.kind,
    tags: row.tags,
    themes: ((row.themes as unknown[] | null) ?? []).filter(isTheme)
})
