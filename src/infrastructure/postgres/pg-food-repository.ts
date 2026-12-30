import type { QueryResultRow } from 'pg'
import { FoodItem } from '@/src/core/domain/food/FoodItem'
import { isMediaType } from '@/src/core/domain/food/MediaType'
import { THUMBNAIL_CONTENT_TYPES, ThumbnailContentType } from '@/src/core/domain/food/thumbnail'
import { isTheme } from '@/src/core/domain/theme/Theme'
import { FoodRepository } from '@/src/core/ports/food-repository'
import type { PgPoolQuery } from '@/infra/database/connectionPool'
import {
    DELETE_FOOD,
    INSERT_FOOD,
    SELECT_ALL_FOOD,
    SELECT_FOOD_BY_ID,
    SELECT_FOOD_THUMBNAIL,
    UPDATE_FOOD
} from '@/infra/database/sql_queries'

export const pgFoodRepository = (query: PgPoolQuery, schema = 'public'): FoodRepository => ({
    async findAll() {
        const { rows } = await query(SELECT_ALL_FOOD(schema), [])
        return rows.map(toFoodItem)
    },
    async findById(id) {
        const { rows } = await query(SELECT_FOOD_BY_ID(schema), [id])
        return rows.length === 0 ? null : toFoodItem(rows[0])
    },
    async save(item, thumbnail) {
        const { rows } = await query(INSERT_FOOD(schema), [
            item.title,
            item.url,
            item.description,
            item.author,
            item.mediaType,
            item.tags,
            item.themes,
            item.createdAt.toISOString(),
            item.updatedAt.toISOString(),
            thumbnail?.contentType ?? null,
            thumbnail ? Buffer.from(thumbnail.bytes) : null
        ])
        return toFoodItem(rows[0])
    },
    async update(id, revision, thumbnail) {
        const replacement = thumbnail.kind === 'replace' ? thumbnail.thumbnail : null
        const { rows } = await query(UPDATE_FOOD(schema), [
            id,
            revision.title,
            revision.url,
            revision.description,
            revision.author,
            revision.mediaType,
            revision.tags,
            revision.themes,
            revision.updatedAt.toISOString(),
            thumbnail.kind,
            replacement?.contentType ?? null,
            replacement ? Buffer.from(replacement.bytes) : null
        ])
        return rows.length === 0 ? null : toFoodItem(rows[0])
    },
    async delete(id) {
        await query(DELETE_FOOD(schema), [id])
    },
    async findThumbnail(id) {
        const { rows } = await query(SELECT_FOOD_THUMBNAIL(schema), [id])
        if (rows.length === 0 || !isThumbnailContentType(rows[0].content_type)) return null
        return { contentType: rows[0].content_type, bytes: new Uint8Array(rows[0].bytes as Buffer) }
    }
})

const isThumbnailContentType = (value: unknown): value is ThumbnailContentType =>
    typeof value === 'string' && (THUMBNAIL_CONTENT_TYPES as readonly string[]).includes(value)

const toFoodItem = (row: QueryResultRow): FoodItem => ({
    id: row.id,
    title: row.title,
    url: row.url,
    description: row.description,
    author: row.author,
    mediaType: isMediaType(row.media_type) ? row.media_type : 'OTHER',
    tags: row.tags,
    themes: ((row.themes as unknown[] | null) ?? []).filter(isTheme),
    hasThumbnail: row.has_thumbnail,
    createdAt: row.created_at,
    updatedAt: row.updated_at
})
