import type { QueryResultRow } from 'pg'
import { Quote } from '@/src/core/domain/quote/Quote'
import { isTheme } from '@/src/core/domain/theme/Theme'
import { QuoteRepository } from '@/src/core/ports/quote-repository'
import type { PgPoolQuery } from '@/infra/database/connectionPool'
import { DELETE_QUOTE, INSERT_QUOTE, SELECT_ALL_QUOTES } from '@/infra/database/sql_queries'

export const pgQuoteRepository = (query: PgPoolQuery, schema = 'public'): QuoteRepository => ({
    async findAll() {
        const { rows } = await query(SELECT_ALL_QUOTES(schema), [])
        return rows.map(toQuote)
    },
    async save(quote) {
        const { rows } = await query(INSERT_QUOTE(schema), [
            quote.text,
            quote.author,
            quote.source,
            quote.year,
            quote.tags,
            quote.themes,
            quote.createdAt.toISOString()
        ])
        return toQuote(rows[0])
    },
    async delete(id) {
        await query(DELETE_QUOTE(schema), [id])
    }
})

const toQuote = (row: QueryResultRow): Quote => ({
    id: row.id,
    text: row.text,
    author: row.author,
    source: row.source,
    year: row.year,
    tags: row.tags,
    themes: ((row.themes as unknown[] | null) ?? []).filter(isTheme),
    createdAt: row.created_at
})
