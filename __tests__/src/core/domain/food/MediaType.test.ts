import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { isMediaType, MEDIA_TYPES, mediaTypeLabel } from '@/src/core/domain/food/MediaType'

describe('MEDIA_TYPES', () => {
    it('should list the article, the video, the podcast and the other media', () => {
        expect(MEDIA_TYPES).toEqual(['ARTICLE', 'VIDEO', 'PODCAST', 'OTHER'])
    })

    it('should match the media types allowed by the food_media_type_check constraint', () => {
        const sql = readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8')
        const constraint = sql.match(/ADD CONSTRAINT food_media_type_check[\s\S]*?ARRAY\s*\[([^\]]*)\]/)

        expect(constraint).not.toBeNull()
        const allowed = constraint![1].split(',').map((mediaType) => mediaType.replace(/'/g, '').trim())
        expect(allowed).toEqual([...MEDIA_TYPES])
    })
})

describe('isMediaType', () => {
    it.each(MEDIA_TYPES)('should accept %s', (mediaType) => {
        expect(isMediaType(mediaType)).toBe(true)
    })

    it.each(['article', 'BOOK', '', null, 3])('should refuse %j', (value) => {
        expect(isMediaType(value)).toBe(false)
    })
})

describe('mediaTypeLabel', () => {
    it.each([
        ['ARTICLE', 'Article'],
        ['VIDEO', 'Vidéo'],
        ['PODCAST', 'Podcast'],
        ['OTHER', 'Autre']
    ] as const)('should label %s as %s', (mediaType, label) => {
        expect(mediaTypeLabel(mediaType)).toBe(label)
    })
})
