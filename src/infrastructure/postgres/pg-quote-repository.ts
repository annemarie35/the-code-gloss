import type { QueryResultRow } from 'pg'
import { Quote } from '@/src/core/domain/quote/Quote'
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
    createdAt: row.created_at
})
