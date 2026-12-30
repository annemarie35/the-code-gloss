import { describe, expect, it } from 'vitest'
import { filterByMediaType } from '@/src/core/domain/food/filter-by-media-type'

const items = [
    { id: 1, mediaType: 'ARTICLE' },
    { id: 2, mediaType: 'VIDEO' },
    { id: 3, mediaType: 'ARTICLE' }
] as const

describe('filterByMediaType', () => {
    it('should keep every item for ALL', () => {
        expect(filterByMediaType([...items], 'ALL')).toEqual(items)
    })

    it('should keep the items of the chosen media type, in their order', () => {
        expect(filterByMediaType([...items], 'ARTICLE').map(({ id }) => id)).toEqual([1, 3])
    })

    it('should give an empty list when no item has the media type', () => {
        expect(filterByMediaType([...items], 'PODCAST')).toEqual([])
    })
})
