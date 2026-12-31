import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { checkThumbnailUrl, MAX_THUMBNAIL_BYTES, THUMBNAIL_CONTENT_TYPES } from '@/src/core/domain/food/thumbnail'
import { invalidThumbnail } from '@/src/core/domain/food/food-errors'
import { err, ok } from '@/src/core/shared/result'

describe('thumbnail', () => {
    it('should accept the PNG, JPEG, WebP and GIF images only', () => {
        expect(THUMBNAIL_CONTENT_TYPES).toEqual(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
    })

    it('should weigh 1 MiB at most', () => {
        expect(MAX_THUMBNAIL_BYTES).toBe(1024 * 1024)
    })

    it('should match the types and the size allowed by the food_thumbnails constraints', () => {
        const sql = readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8')
        const types = sql.match(/CONSTRAINT food_thumbnails_content_type_check[\s\S]*?ARRAY\s*\[([^\]]*)\]/)
        const size = sql.match(/CONSTRAINT food_thumbnails_size_check CHECK \(octet_length\(bytes\) <= (\d+)\)/)

        expect(types![1].split(',').map((type) => type.replace(/'/g, '').trim())).toEqual([...THUMBNAIL_CONTENT_TYPES])
        expect(Number(size![1])).toBe(MAX_THUMBNAIL_BYTES)
    })
})

describe('checkThumbnailUrl', () => {
    it.each([null, undefined, '', '   '])('should give no address for %j', (value) => {
        expect(checkThumbnailUrl(value)).toEqual(ok(null))
    })

    it('should normalize an http or https address', () => {
        expect(checkThumbnailUrl(' https://Example.com/a b.png ')).toEqual(ok('https://example.com/a%20b.png'))
        expect(checkThumbnailUrl('http://example.com/a.png')).toEqual(ok('http://example.com/a.png'))
    })

    it('should refuse an address that cannot be read', () => {
        expect(checkThumbnailUrl('pas une adresse')).toEqual(
            err(invalidThumbnail("L'adresse de la miniature est invalide"))
        )
    })

    it.each(['ftp://example.com/a.png', 'data:image/png;base64,AAAA', 'file:///etc/passwd'])(
        'should refuse %s',
        (url) => {
            expect(checkThumbnailUrl(url)).toEqual(
                err(invalidThumbnail("L'adresse de la miniature doit commencer par http:// ou https://"))
            )
        }
    )

    it('should refuse an address longer than 2000 characters', () => {
        expect(checkThumbnailUrl(`https://example.com/${'a'.repeat(1981)}`)).toEqual(
            err(invalidThumbnail("L'adresse de la miniature ne doit pas dépasser 2000 caractères"))
        )
        expect(checkThumbnailUrl(`https://example.com/${'a'.repeat(1980)}`).ok).toBe(true)
    })
})
