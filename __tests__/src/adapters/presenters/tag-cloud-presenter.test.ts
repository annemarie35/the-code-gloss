import { describe, expect, it } from 'vitest'
import { toTagCloudDto } from '@/src/adapters/presenters/tag-cloud-presenter'

describe('toTagCloudDto', () => {
    it('should expose each tag and each theme with its total and its uses for each kind of item', () => {
        expect(
            toTagCloudDto({
                tags: [{ name: 'Design', total: 3, gloses: 2, people: 1, quotes: 0 }],
                themes: [{ theme: 'CRAFT', total: 2, gloses: 1, people: 0, quotes: 1 }]
            })
        ).toStrictEqual({
            tags: [{ name: 'Design', total: 3, gloses: 2, people: 1, quotes: 0 }],
            themes: [{ theme: 'CRAFT', total: 2, gloses: 1, people: 0, quotes: 1 }]
        })
    })

    it('should keep an empty cloud empty', () => {
        expect(toTagCloudDto({ tags: [], themes: [] })).toStrictEqual({ tags: [], themes: [] })
    })
})
