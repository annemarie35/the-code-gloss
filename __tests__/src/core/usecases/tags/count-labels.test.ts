import { describe, expect, it } from 'vitest'
import { countLabels } from '@/src/core/usecases/tags/count-labels'
import { inMemoryLabelledItemReader } from '@/__tests__/fakes/in-memory-labelled-item-reader'

describe('countLabels', () => {
    it('should count the tags and the themes of every item that the reader finds', async () => {
        const labelledItemReader = inMemoryLabelledItemReader([
            { kind: 'glose', tags: 'Design, Testing', themes: ['CRAFT'] },
            { kind: 'person', tags: 'design', themes: [] },
            { kind: 'quote', tags: null, themes: ['CRAFT'] }
        ])

        expect(await countLabels({ labelledItemReader })()).toEqual({
            tags: [
                { name: 'Design', total: 2, gloses: 1, people: 1, quotes: 0 },
                { name: 'Testing', total: 1, gloses: 1, people: 0, quotes: 0 }
            ],
            themes: [{ theme: 'CRAFT', total: 2, gloses: 1, people: 0, quotes: 1 }]
        })
    })

    it('should return an empty cloud when there is no item', async () => {
        expect(await countLabels({ labelledItemReader: inMemoryLabelledItemReader() })()).toEqual({
            tags: [],
            themes: []
        })
    })
})
