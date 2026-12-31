import { describe, expect, it } from 'vitest'
import { normalizeTags } from '@/src/core/domain/tag/normalize-tags'

describe('normalizeTags', () => {
    it('should join the tags with a comma and a space', () => {
        expect(normalizeTags('Code,Communication')).toBe('Code, Communication')
    })

    it('should remove the spaces around each tag and the empty tags', () => {
        expect(normalizeTags('  Code , , Communication ,')).toBe('Code, Communication')
    })

    it('should keep each tag once', () => {
        expect(normalizeTags('Code, Communication, Code')).toBe('Code, Communication')
    })

    it.each([null, undefined, '', ' , '])('should give an empty text for %j', (tags) => {
        expect(normalizeTags(tags)).toBe('')
    })
})
