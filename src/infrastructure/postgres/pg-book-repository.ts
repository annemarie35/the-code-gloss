import type { QueryResultRow } from 'pg'
import { Book } from '@/src/core/domain/book/Book'
import { bookNotFound, duplicateIsbn } from '@/src/core/domain/book/book-errors'
import { THUMBNAIL_CONTENT_TYPES, ThumbnailContentType } from '@/src/core/domain/food/thumbnail'
import { isTheme } from '@/src/core/domain/theme/Theme'
import { BookRepository } from '@/src/core/ports/book-repository'
import { err, ok } from '@/src/core/shared/result'
import type { PgPoolQuery } from '@/infra/database/connectionPool'
import {
    DELETE_BOOK,
    INSERT_BOOK,
    SELECT_ALL_BOOKS,
    SELECT_BOOK_BY_ID,
    SELECT_BOOK_COVER,
    UPDATE_BOOK
} from '@/infra/database/sql_queries'

const UNIQUE_VIOLATION = '23505'
const ISBN_CONSTRAINT = 'books_isbn_key'

const isDuplicateIsbn = (error: unknown) =>
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === UNIQUE_VIOLATION &&
    'constraint' in error &&
    error.constraint === ISBN_CONSTRAINT

export const pgBookRepository = (query: PgPoolQuery, schema = 'public'): BookRepository => ({
    async findAll() {
        const { rows } = await query(SELECT_ALL_BOOKS(schema), [])
        return rows.map(toBook)
    },
    async findById(id) {
        const { rows } = await query(SELECT_BOOK_BY_ID(schema), [id])
        return rows.length === 0 ? null : toBook(rows[0])
    },
    async save(book, cover) {
        try {
            const { rows } = await query(INSERT_BOOK(schema), [
                book.isbn,
                book.title,
                book.subtitle,
                book.authors,
                book.publisher,
                book.publishedYear,
                book.pageCount,
                book.note,
                book.tags,
                book.themes,
                book.createdAt.toISOString(),
                book.updatedAt.toISOString(),
                cover?.contentType ?? null,
                cover ? Buffer.from(cover.bytes) : null
            ])
            return ok(toBook(rows[0]))
        } catch (error) {
            if (isDuplicateIsbn(error)) return err(duplicateIsbn(book.isbn))
            throw error
        }
    },
    async update(id, revision, cover) {
        const replacement = cover.kind === 'replace' ? cover.cover : null
        try {
            const { rows } = await query(UPDATE_BOOK(schema), [
                id,
                revision.isbn,
                revision.title,
                revision.subtitle,
                revision.authors,
                revision.publisher,
                revision.publishedYear,
                revision.pageCount,
                revision.note,
                revision.tags,
                revision.themes,
                revision.updatedAt.toISOString(),
                cover.kind,
                replacement?.contentType ?? null,
                replacement ? Buffer.from(replacement.bytes) : null
            ])
            return rows.length === 0 ? err(bookNotFound(id)) : ok(toBook(rows[0]))
        } catch (error) {
            if (isDuplicateIsbn(error)) return err(duplicateIsbn(revision.isbn))
            throw error
        }
    },
    async delete(id) {
        await query(DELETE_BOOK(schema), [id])
    },
    async findCover(id) {
        const { rows } = await query(SELECT_BOOK_COVER(schema), [id])
        if (rows.length === 0 || !isCoverContentType(rows[0].content_type)) return null
        return { contentType: rows[0].content_type, bytes: new Uint8Array(rows[0].bytes as Buffer) }
    }
})

const isCoverContentType = (value: unknown): value is ThumbnailContentType =>
    typeof value === 'string' && (THUMBNAIL_CONTENT_TYPES as readonly string[]).includes(value)

const toBook = (row: QueryResultRow): Book => ({
    id: row.id,
    isbn: row.isbn,
    title: row.title,
    subtitle: row.subtitle,
    authors: row.authors,
    publisher: row.publisher,
    publishedYear: row.published_year,
    pageCount: row.page_count,
    note: row.note,
    tags: row.tags,
    themes: ((row.themes as unknown[] | null) ?? []).filter(isTheme),
    hasCover: row.has_cover,
    createdAt: row.created_at,
    updatedAt: row.updated_at
})
